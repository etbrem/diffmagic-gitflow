import org.eclipse.jdt.core.dom.*;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

import java.io.File;
import java.io.FileOutputStream;
import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public class Main {
    // Base directory for input/output files (LIN-19: per-run FILES_DIR override).
    private static String filesBaseDir() {
        String fromEnv = System.getenv("DIFFMAGIC_FILES_DIR");
        if (fromEnv == null || fromEnv.isEmpty()) {
            fromEnv = System.getenv("FILES_DIR");
        }
        if (fromEnv != null && !fromEnv.isEmpty()) {
            String path = new File(fromEnv).getAbsolutePath();
            return path.endsWith(File.separator) ? path : path + File.separator;
        }
        return ".." + File.separator + ".." + File.separator + "difftastic" + File.separator + "Files" + File.separator;
    }
    
    // Custom PrintStream to capture output
    private static StringBuilder logBuffer = new StringBuilder();
    private static PrintStream originalOut;
    private static PrintStream originalErr;

    private static final DateTimeFormatter LOG_TIME_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS");

    // D-004: runtime gate, belt-and-braces with the build-time INSTRUMENTATION=off path.
    private static final boolean LOGGING_ENABLED = initLoggingEnabled();

    private static boolean initLoggingEnabled() {
        String mode = System.getenv("DIFFMAGIC_INSTRUMENTATION");
        if (mode == null || mode.trim().isEmpty()) {
            return true;
        }
        mode = mode.trim();
        return !(mode.equals("0") || mode.equalsIgnoreCase("off"));
    }

    private static void logWithTimestamp(String message) {
        if (!LOGGING_ENABLED) {
            return;
        }
        String location = StackWalker.getInstance()
                .walk(stream -> stream.skip(1).findFirst()
                        .map(frame -> frame.getFileName() + ":" + frame.getLineNumber())
                        .orElse("?:?"));
        System.out.println("[" + LocalDateTime.now().format(LOG_TIME_FORMAT) + " " + location + "] "
                + message);
    }

    // Edges in the name resolution graph
    static class Edge {
        String from;
        String to;
        int fromId;
        int toId;  // May be -1 if binding doesn't have a corresponding node

        public Edge(String from, String to, int fromId, int toId) {
            this.from = from;
            this.to = to;
            this.fromId = fromId;
            this.toId = toId;
        }
    }

    static class FileDetails {
        String fileName;
        List<Edge> nameResEdges;
        Map<String, Object> syntax;

        public FileDetails(String fileName, List<Edge> nameResEdges, Map<String, Object> syntax) {
            this.fileName = fileName;
            this.nameResEdges = nameResEdges;
            this.syntax = syntax;
        }
    }

    // ------------------------------------------------------------------
    // LIN-12 instrumentation: aggregate phase timings for the JDT stage.
    // Fail-open: timings never change the pipeline outputs and never throw.
    // One JSON object per line; schema: instrumentation/events.schema.json.
    // ------------------------------------------------------------------
    static final class Inst {
        private static final String LANG = "java";
        private static PrintStream sink;
        private static String mode = "0";
        private static long seq = 0L;

        static void start() {
            try {
                String m = System.getenv("DIFFMAGIC_INSTRUMENTATION");
                mode = (m == null || m.isEmpty()) ? "1" : m;
                if (mode.equals("0") || mode.equals("off")) {
                    mode = "0";
                    return;
                }
                String path = System.getenv("DIFFMAGIC_TIMINGS_DETAIL");
                if (path == null || path.isEmpty()) {
                    String ledger = System.getenv("DIFFMAGIC_TIMINGS_FILE");
                    if (ledger != null && !ledger.isEmpty()) {
                        File parent = new File(ledger).getAbsoluteFile().getParentFile();
                        path = new File(parent == null ? "." : parent.getPath(), "timings_detail.jsonl").getPath();
                    }
                }
                if (path == null || path.isEmpty()) {
                    return;
                }
                sink = new PrintStream(new FileOutputStream(path, true), false, "UTF-8");
            } catch (Throwable t) {
                sink = null;
            }
        }

        static void close() {
            try {
                if (sink != null) {
                    sink.flush();
                    sink.close();
                }
            } catch (Throwable t) {
                // ignore
            }
            sink = null;
        }

        static boolean on() { return sink != null; }

        static boolean detail() { return sink != null && !"summary".equals(mode); }

        static long begin() { return sink == null ? 0L : System.nanoTime(); }

        static String runScope() { return "{\"kind\":\"run\"}"; }

        static String stageScope(String name) {
            return "{\"kind\":\"stage\",\"name\":" + q(name) + "}";
        }

        static String fileScope(String path) {
            return "{\"kind\":\"file\",\"path\":" + q(path) + "}";
        }

        static void emit(String name, String scopeJson, long t0, String attrsJson) {
            emitStatus(name, scopeJson, t0, "ok", attrsJson);
        }

        static void emitStatus(String name, String scopeJson, long t0, String status, String attrsJson) {
            long dur = t0 == 0L ? 0L : System.nanoTime() - t0;
            emitNs(name, scopeJson, dur, status, attrsJson);
        }

        static void emitDur(String name, String scopeJson, long durNs, String attrsJson) {
            emitNs(name, scopeJson, durNs, "ok", attrsJson);
        }

        static void emitNs(String name, String scopeJson, long durNs, String status, String attrsJson) {
            if (sink == null) {
                return;
            }
            long dur = durNs < 0L ? 0L : durNs;
            try {
                seq++;
                sink.print("{\"v\":1,\"seq\":" + seq
                        + ",\"ts_ms\":" + System.currentTimeMillis()
                        + ",\"dur_ns\":" + dur
                        + ",\"lang\":\"" + LANG + "\""
                        + ",\"name\":" + q(name)
                        + ",\"status\":\"" + status + "\""
                        + ",\"scope\":" + scopeJson
                        + attrsJson + "}\n");
                sink.flush();
            } catch (Throwable t) {
                // fail-open: never break the pipeline for instrumentation
            }
        }

        static String q(String s) {
            if (s == null) {
                return "\"\"";
            }
            StringBuilder b = new StringBuilder(s.length() + 2);
            b.append('"');
            for (int i = 0; i < s.length(); i++) {
                char c = s.charAt(i);
                switch (c) {
                    case '"': b.append("\\\""); break;
                    case '\\': b.append("\\\\"); break;
                    case '\n': b.append("\\n"); break;
                    case '\r': b.append("\\r"); break;
                    case '\t': b.append("\\t"); break;
                    default:
                        if (c < 0x20) {
                            b.append(String.format("\\u%04x", (int) c));
                        } else {
                            b.append(c);
                        }
                }
            }
            return b.append('"').toString();
        }

        static String sideAttrs(String side, String extra) {
            return ",\"attrs\":{\"side\":" + q(side) + ",\"clock\":\"monotonic\"" + (extra == null ? "" : extra) + "}";
        }

        private static final java.util.LinkedHashMap<String, Long> phases = new java.util.LinkedHashMap<>();
        private static final java.util.LinkedHashMap<String, Long> counts = new java.util.LinkedHashMap<>();

        static void phase(String name, long t0) {
            if (sink == null || t0 == 0L) {
                return;
            }
            long ns = System.nanoTime() - t0;
            phases.put(name, ns < 0L ? 0L : ns);
        }

        static void count(String name, long value) {
            if (sink == null) {
                return;
            }
            counts.put(name, value);
        }

        static String stepsAttrs(long jvmMs, long mainNs) {
            StringBuilder b = new StringBuilder();
            long accounted = 0L;
            b.append(",\"attrs\":{");
            boolean first = true;
            for (Map.Entry<String, Long> e : phases.entrySet()) {
                long ns = e.getValue() == null ? 0L : e.getValue().longValue();
                accounted += ns;
                b.append(first ? "" : ",").append("\"").append(e.getKey()).append("_ms\":")
                        .append(String.format(java.util.Locale.ROOT, "%.3f", ns / 1000000.0));
                first = false;
            }
            long mainMs = mainNs / 1000000L;
            b.append(first ? "" : ",").append("\"main_ms\":").append(mainMs);
            if (jvmMs > 0L) {
                b.append(",\"jvm_ms\":").append(jvmMs);
                long startup = jvmMs - mainMs;
                b.append(",\"jvm_startup_ms\":").append(startup < 0L ? 0L : startup);
            }
            b.append(",\"accounted_ms\":").append(accounted / 1000000L);
            b.append(",\"unaccounted_ms\":").append((mainNs - accounted) / 1000000L);
            for (Map.Entry<String, Long> e : counts.entrySet()) {
                b.append(",\"").append(e.getKey()).append("\":").append(e.getValue());
            }
            b.append(",\"clock\":\"monotonic\"}");
            return b.toString();
        }

        static long delta(Map<String, Long> before, Map<String, Long> after, String key) {
            if (after == null) {
                return 0L;
            }
            Long a = after.get(key);
            Long b = before == null ? null : before.get(key);
            return (a == null ? 0L : a.longValue()) - (b == null ? 0L : b.longValue());
        }
    }

    public static void main(String[] args) {
        Inst.start();
        long instJvmStartMs = -1L;
        try {
            instJvmStartMs = java.lang.management.ManagementFactory.getRuntimeMXBean().getStartTime();
        } catch (Throwable ignored) {
            instJvmStartMs = -1L;
        }
        long instMainT0 = Inst.begin();
        boolean instOk = true;
        try {
            // Set up logging
            long instSetupT0 = Inst.begin();
            setupLogging();
            Inst.phase("setup", instSetupT0);
            logWithTimestamp("main: start");

            File base = new File(filesBaseDir());
            System.out.println("Base absolute path: " + base.getAbsolutePath());
            // Two directories for LHS and RHS comparison
            String lhsSourceDir = filesBaseDir() + "lhs";
            String rhsSourceDir = filesBaseDir() + "rhs";

            // Process LHS files
            long instListT0 = Inst.begin();
            List<String> lhsJavaFiles = getAllJavaFiles(new File(lhsSourceDir));
            java.util.Collections.sort(lhsJavaFiles);  // Sort for consistent ordering
            Inst.phase("list_lhs", instListT0);
            Inst.count("lhs_files", lhsJavaFiles.size());
            long instProcessT0 = Inst.begin();
            FilesResult lhsResult = processFiles(lhsJavaFiles, 1, "lhs");
            Inst.phase("process_lhs", instProcessT0);
            List<FileDetails> lhsFilesDetails = lhsResult.filesDetails;

            // Process RHS files (need both before assigning IDs)
            int lastLhsUniqueId = SyntaxVisitor.getLastUniqueId();
            long instListRhsT0 = Inst.begin();
            List<String> rhsJavaFiles = getAllJavaFiles(new File(rhsSourceDir));
            java.util.Collections.sort(rhsJavaFiles);  // Sort for consistent ordering
            Inst.phase("list_rhs", instListRhsT0);
            Inst.count("rhs_files", rhsJavaFiles.size());
            long instProcessRhsT0 = Inst.begin();
            FilesResult rhsResult = processFiles(rhsJavaFiles, lastLhsUniqueId + 1, "rhs");
            Inst.phase("process_rhs", instProcessRhsT0);
            List<FileDetails> rhsFilesDetails = rhsResult.filesDetails;
            // Prepare output structures
            List<Edge> lhsNameResEdges = new ArrayList<>();
            List<Edge> rhsNameResEdges = new ArrayList<>();
            Map<String, Object> lhsSyntaxes = new java.util.LinkedHashMap<>();
            Map<String, Object> rhsSyntaxes = new java.util.LinkedHashMap<>();
            Map<String, Object> lhsOutput = new java.util.LinkedHashMap<>();
            Map<String, Object> rhsOutput = new java.util.LinkedHashMap<>();

            // Collect LHS data
            for (FileDetails fileDetails : lhsFilesDetails) {
                lhsNameResEdges.addAll(fileDetails.nameResEdges);
                String fileName = new File(fileDetails.fileName).getName();
                lhsSyntaxes.put(fileName, fileDetails.syntax);
            }

            // Collect RHS data
            for (FileDetails fileDetails : rhsFilesDetails) {
                rhsNameResEdges.addAll(fileDetails.nameResEdges);
                String fileName = new File(fileDetails.fileName).getName();
                rhsSyntaxes.put(fileName, fileDetails.syntax);
            }

            // Assign IDs in interleaved order
            long instAssignT0 = Inst.begin();
            int[] idCounter = {1};
            int instPairs = 0;
            java.util.Iterator<Map.Entry<String, Object>> lhsIter = lhsSyntaxes.entrySet().iterator();
            java.util.Iterator<Map.Entry<String, Object>> rhsIter = rhsSyntaxes.entrySet().iterator();
            
            // order breaks if there are added files- TODO
            while (lhsIter.hasNext() && rhsIter.hasNext()) {
                instPairs++;
                idCounter[0] = 1;
                // Assign IDs to LHS file
                Map.Entry<String, Object> lhsEntry = lhsIter.next();
                if (lhsEntry.getValue() instanceof Map) {
                    assignDFSIds((Map<String, Object>) lhsEntry.getValue(), idCounter);
                }
                
                // Assign IDs to corresponding RHS file
                Map.Entry<String, Object> rhsEntry = rhsIter.next();
                if (rhsEntry.getValue() instanceof Map) {
                    assignDFSIds((Map<String, Object>) rhsEntry.getValue(), idCounter);
                }
            }

            Inst.emit("jdt.assign_ids", Inst.runScope(), instAssignT0,
                    ",\"attrs\":{\"lhs_files\":" + lhsSyntaxes.size()
                    + ",\"rhs_files\":" + rhsSyntaxes.size()
                    + ",\"pairs\":" + instPairs
                    + ",\"clock\":\"monotonic\"}");
            Inst.phase("assign_ids", instAssignT0);

            lhsOutput.put("nameResEdges", lhsNameResEdges);
            rhsOutput.put("nameResEdges", rhsNameResEdges);
            lhsOutput.put("syntax", lhsSyntaxes);
            rhsOutput.put("syntax", rhsSyntaxes);
            lhsOutput.put("fakeNodes", lhsResult.fakeNodeIds);
            rhsOutput.put("fakeNodes", rhsResult.fakeNodeIds);

            // Stream JSON directly to files to avoid huge in-memory strings
            Gson gson = new GsonBuilder().setPrettyPrinting().create();

            // Save LHS JSON to file
            long instSerT0 = Inst.begin();
            boolean instSerOk = true;
            try (FileWriter file = new FileWriter(filesBaseDir() + "lhs.json")) {
                gson.toJson(lhsOutput, file);
                System.out.println("\nLHS JSON saved to: " + filesBaseDir() + "lhs.json");
            } catch (IOException e) {
                instSerOk = false;
                System.err.println("\nError saving LHS JSON to file: " + e.getMessage());
            }
            Inst.emitStatus("jdt.serialize", Inst.runScope(), instSerT0, instSerOk ? "ok" : "failed",
                    Inst.sideAttrs("lhs", ""));
            Inst.phase("serialize_lhs", instSerT0);

            // Save RHS JSON to file
            instSerT0 = Inst.begin();
            instSerOk = true;
            try (FileWriter file = new FileWriter(filesBaseDir() + "rhs.json")) {
                gson.toJson(rhsOutput, file);
                System.out.println("\nRHS JSON saved to: " + filesBaseDir() + "rhs.json");
            } catch (IOException e) {
                instSerOk = false;
                System.err.println("\nError saving RHS JSON to file: " + e.getMessage());
            }
            Inst.emitStatus("jdt.serialize", Inst.runScope(), instSerT0, instSerOk ? "ok" : "failed",
                    Inst.sideAttrs("rhs", ""));
            Inst.phase("serialize_rhs", instSerT0);

            long instChildT0 = Inst.begin();
            executeScript("Shell", "bash", 
                "../../difftastic/diffmagic.sh");
            Inst.phase("child_shell", instChildT0);
            
            instChildT0 = Inst.begin();
            executeScript("Python", 
                "python",
                ".." + File.separator + ".." + File.separator +
                "diffmagic" + File.separator + "novel_components.py");
            Inst.phase("child_components", instChildT0);

            instChildT0 = Inst.begin();
            executeScript("Python (precompute diffs)",
                "python",
                ".." + File.separator + ".." + File.separator +
                "diffmagic" + File.separator + "precompute_diffs.py");
            Inst.phase("child_diffs", instChildT0);

        } catch (Exception e) {
            instOk = false;
            e.printStackTrace();
        } finally {
            long instSaveT0 = Inst.begin();
            logWithTimestamp("main: end");
            // Save log and restore original streams
            saveLogAndRestore();
            Inst.phase("save_log", instSaveT0);
            long instMainNs = instMainT0 == 0L ? 0L : System.nanoTime() - instMainT0;
            long instJvmMs = instJvmStartMs <= 0L ? 0L : System.currentTimeMillis() - instJvmStartMs;
            Inst.emitNs("java.steps", Inst.runScope(), instMainNs, instOk ? "ok" : "failed",
                    Inst.stepsAttrs(instJvmMs, instMainNs));
            Inst.close();
        }
    }
    
    private static void setupLogging() {
        // Store original streams
        originalOut = System.out;
        originalErr = System.err;
        
        // Create custom PrintStream that writes to both console and buffer
        PrintStream teeOut = new PrintStream(originalOut) {
            @Override
            public void println(String x) {
                originalOut.println(x);
                logBuffer.append(x).append(System.lineSeparator());
            }
            
            @Override
            public void print(String s) {
                originalOut.print(s);
                logBuffer.append(s);
            }
        };
        
        PrintStream teeErr = new PrintStream(originalErr) {
            @Override
            public void println(String x) {
                originalErr.println(x);
                logBuffer.append("ERROR: ").append(x).append(System.lineSeparator());
            }
            
            @Override
            public void print(String s) {
                originalErr.print(s);
                logBuffer.append("ERROR: ").append(s);
            }
        };
        
        // Replace system streams
        System.setOut(teeOut);
        System.setErr(teeErr);
    }
    
    private static int executeScript(String scriptType, String executable, String scriptPath) {
        long instT0 = Inst.begin();
        String instName = new File(scriptPath).getName();
        logWithTimestamp("executeScript: start - " + scriptType);
        try {
            System.out.println("\n=== Executing " + scriptType + " Script ===");
            System.out.println("Executable: " + executable);
            System.out.println("Script path: " + scriptPath);
            
            ProcessBuilder processBuilder = new ProcessBuilder(executable, scriptPath);
            processBuilder.redirectErrorStream(true);
            
            Process process = processBuilder.start();
            
            // Capture and print the script output
            java.io.BufferedReader reader = new java.io.BufferedReader(
                new java.io.InputStreamReader(process.getInputStream()));
            String line;
            while ((line = reader.readLine()) != null) {
                System.out.println("[" + scriptType + "] " + line);
            }
            
            int exitCode = process.waitFor();
            System.out.println(scriptType + " script completed with exit code: " + exitCode);
            
            if (exitCode != 0) {
                System.err.println("Warning: " + scriptType + " script exited with non-zero status");
            }
            Inst.emitStatus("stage.child", Inst.stageScope(instName), instT0,
                    exitCode == 0 ? "ok" : "failed",
                    ",\"attrs\":{\"type\":" + Inst.q(scriptType)
                    + ",\"exit_code\":" + exitCode
                    + ",\"clock\":\"monotonic\"}");
            return exitCode;
        } catch (IOException e) {
            System.err.println("Error executing " + scriptType + " script: " + e.getMessage());
            System.err.println("Make sure the executable is available and the script path is correct");
            Inst.emitStatus("stage.child", Inst.stageScope(instName), instT0, "failed",
                    ",\"attrs\":{\"type\":" + Inst.q(scriptType)
                    + ",\"exit_code\":-1,\"clock\":\"monotonic\"}");
            return -1;
        } catch (InterruptedException e) {
            System.err.println(scriptType + " script execution was interrupted: " + e.getMessage());
            Thread.currentThread().interrupt();
            Inst.emitStatus("stage.child", Inst.stageScope(instName), instT0, "failed",
                    ",\"attrs\":{\"type\":" + Inst.q(scriptType)
                    + ",\"exit_code\":-2,\"clock\":\"monotonic\"}");
            return -2;
        } finally {
            logWithTimestamp("executeScript: end - " + scriptType);
        }
    }
    
    private static void saveLogAndRestore() {
        // Restore original streams first
        System.setOut(originalOut);
        System.setErr(originalErr);
        
        // Save log to file
        try (FileWriter logFile = new FileWriter(filesBaseDir() + "log.txt")) {
            logFile.write(logBuffer.toString());
            System.out.println("\nLog saved to: " + filesBaseDir() + "log.txt");
        } catch (IOException e) {
            System.err.println("\nError saving log to file: " + e.getMessage());
        }
    }
    
    // Recursively collect all .java files in a directory
    public static List<String> getAllJavaFiles(File directory) {
        logWithTimestamp("getAllJavaFiles: start - " + directory.getAbsolutePath());
        List<String> javaFiles = new ArrayList<>();
        
        if (!directory.exists()) {
            System.err.println("Warning: Directory does not exist: " + directory.getAbsolutePath());
            logWithTimestamp("getAllJavaFiles: end - " + directory.getAbsolutePath() + " (0 files)");
            return javaFiles;
        }
        
        if (!directory.isDirectory()) {
            System.err.println("Warning: Path is not a directory: " + directory.getAbsolutePath());
            logWithTimestamp("getAllJavaFiles: end - " + directory.getAbsolutePath() + " (0 files)");
            return javaFiles;
        }
        
        File[] files = directory.listFiles();
        if (files == null) {
            System.err.println("Warning: Cannot access directory contents: " + directory.getAbsolutePath());
            logWithTimestamp("getAllJavaFiles: end - " + directory.getAbsolutePath() + " (0 files)");
            return javaFiles;
        }
        
        // Sort files for consistent ordering
        java.util.Arrays.sort(files);
        
        for (File file : files) {
            if (file.isDirectory()) {
                javaFiles.addAll(getAllJavaFiles(file));
            } else if (file.getName().endsWith(".java")) {
                javaFiles.add(file.getAbsolutePath());
            }
        }
        logWithTimestamp("getAllJavaFiles: end - " + directory.getAbsolutePath()
                + " (" + javaFiles.size() + " files)");
        return javaFiles;
    }
    
    private static class FilesResult {
    	List<FileDetails> filesDetails;
    	List<String> fakeNodeIds;
    }
    
    // Helper method to process files with batch parsing approach
    private static FilesResult processFiles(
            List<String> javaFiles,
            int startUniqueId,
            String side) throws Exception {
        logWithTimestamp("processFiles: start (files=" + javaFiles.size()
                + ", startUniqueId=" + startUniqueId + ")");
        try {
        List<FileDetails> filesDetails = new ArrayList<>();
        String sideRoot = new File(filesBaseDir() + side).getAbsolutePath() + File.separator;
        long instParseT0 = 0L;
        long instEdgesT0 = 0L;
        long instSyntaxT0 = 0L;

        // Classpath setup
        String[] classpathEntries = { System.getProperty("java.home") + File.separator + "lib" + File.separator + "rt.jar" };
        String[] sourcepathEntries = { new File(javaFiles.get(0)).getParent() };

        SyntaxVisitor.setStartingUniqueId(startUniqueId);

        // Prepare arrays for batch compilation
        String[] sourceFilePaths = javaFiles.toArray(new String[0]);
        String[] sourceEncodings = new String[javaFiles.size()];
        for (int i = 0; i < sourceEncodings.length; i++) {
            sourceEncodings[i] = "UTF-8";
        }
        
        // Encoding array for sourcepath entries (not source files)
        String[] sourcepathEncodings = new String[sourcepathEntries.length];
        for (int i = 0; i < sourcepathEncodings.length; i++) {
            sourcepathEncodings[i] = "UTF-8";
        }

        // Set up compiler options
        Map<String, String> options = new HashMap<>();
        options.put("org.eclipse.jdt.core.compiler.source", "24");
        options.put("org.eclipse.jdt.core.compiler.codegen.targetPlatform", "24");
        options.put("org.eclipse.jdt.core.compiler.compliance", "24");

        // BATCH PARSING: Parse all compilation units together
        System.out.println("\nBatch parsing all compilation units...");
        
        ASTParser parser = ASTParser.newParser(AST.getJLSLatest());
        parser.setKind(ASTParser.K_COMPILATION_UNIT);
        parser.setResolveBindings(true);
        parser.setBindingsRecovery(true);
        parser.setEnvironment(classpathEntries, sourcepathEntries, sourcepathEncodings, true);
        parser.setCompilerOptions(options);

        // Store compilation units in order
        final List<CompilationUnit> compilationUnits = new ArrayList<>();
        final Map<String, Integer> filePathToIndex = new HashMap<>();
        
        // Build index mapping
        for (int i = 0; i < sourceFilePaths.length; i++) {
            filePathToIndex.put(sourceFilePaths[i], i);
            compilationUnits.add(null); // placeholder
        }

        FileASTRequestor requestor = new FileASTRequestor() {
            @Override
            public void acceptAST(String sourceFilePath, CompilationUnit ast) {
                Integer index = filePathToIndex.get(sourceFilePath);
                if (index != null) {
                    compilationUnits.set(index, ast);
                    System.out.println("Parsed: " + new File(sourceFilePath).getName() + " (index: " + index + ")");
                } else {
                    System.err.println("Warning: Received AST for unknown file: " + sourceFilePath);
                }
            }
        };

        // Perform batch parsing - use sourceEncodings for the source files
        instParseT0 = Inst.begin();
        parser.createASTs(sourceFilePaths, sourceEncodings, new String[0], requestor, null);
        Inst.emit("jdt.batch_parse", Inst.runScope(), instParseT0,
                Inst.sideAttrs(side, ",\"files\":" + sourceFilePaths.length));

        // Verify all compilation units were created
        for (int i = 0; i < compilationUnits.size(); i++) {
            if (compilationUnits.get(i) == null) {
                System.err.println("Error: Failed to parse " + sourceFilePaths[i]);
                throw new RuntimeException("Failed to parse file: " + sourceFilePaths[i]);
            }
        }

        // Create EdgeAdder with all compilation units
        EdgeAdder edgeAdder = new EdgeAdder(compilationUnits);

        // PROCESS: Resolve bindings and create syntax trees
        System.out.println("\nProcessing parsed compilation units...");
        long instEdgesTotal = 0L;
        long instSyntaxTotal = 0L;
        int instEdgesSum = 0;
        long instSimpleNamesSum = 0L;
        Map<String, Long> instSyntaxSum = null;
        boolean instOn = Inst.on();
        boolean instDetail = Inst.detail();
        for (int i = 0; i < javaFiles.size(); i++) {
            String filePath = javaFiles.get(i);
            CompilationUnit compilationUnit = compilationUnits.get(i);
            
            // Read source for syntax visitor
            char[] source = new String(Files.readAllBytes(Paths.get(filePath))).toCharArray();
            
            // Add edges for this compilation unit
            int instEdgesBefore = 0;
            long instNamesBefore = 0L;
            Map<String, Long> instCountersBefore = null;
            if (instOn) {
                instEdgesBefore = edgeAdder.edgeCount();
                instNamesBefore = edgeAdder.simpleNameVisits();
                instCountersBefore = SyntaxVisitor.counters();
            }
            instEdgesT0 = Inst.begin();
            edgeAdder.addEdgesForCompilationUnit(compilationUnit);
            long instEdgesNs = (instEdgesT0 == 0L) ? 0L : System.nanoTime() - instEdgesT0;

            // Create syntax tree for this compilation unit
            instSyntaxT0 = Inst.begin();
            SyntaxVisitor syntaxVisitor = new SyntaxVisitor(compilationUnit, source);
            compilationUnit.accept(syntaxVisitor);
            long instSyntaxNs = (instSyntaxT0 == 0L) ? 0L : System.nanoTime() - instSyntaxT0;
            Map<String, Object> syntax = syntaxVisitor.syntaxMap;

            if (instOn) {
                int instEdgesAdded = edgeAdder.edgeCount() - instEdgesBefore;
                long instNamesVisited = edgeAdder.simpleNameVisits() - instNamesBefore;
                Map<String, Long> instCountersAfter = SyntaxVisitor.counters();

                instEdgesTotal += instEdgesNs;
                instSyntaxTotal += instSyntaxNs;
                instEdgesSum += instEdgesAdded;
                instSimpleNamesSum += instNamesVisited;

                if (instDetail) {
                    String rel = filePath.startsWith(sideRoot)
                            ? filePath.substring(sideRoot.length())
                            : new File(filePath).getName();
                    String instRel = rel.replace(File.separatorChar, '/');
                    Inst.emitDur("jdt.edges", Inst.fileScope(instRel), instEdgesNs,
                            Inst.sideAttrs(side, ",\"edges_added\":" + instEdgesAdded
                                    + ",\"simple_names\":" + instNamesVisited
                                    + ",\"edges_before\":" + instEdgesBefore));
                    Inst.emitDur("jdt.syntax", Inst.fileScope(instRel), instSyntaxNs,
                            Inst.sideAttrs(side, ",\"nodes\":" + Inst.delta(instCountersBefore, instCountersAfter, "nodes")
                                    + ",\"atoms\":" + Inst.delta(instCountersBefore, instCountersAfter, "atoms")
                                    + ",\"lists\":" + Inst.delta(instCountersBefore, instCountersAfter, "lists")
                                    + ",\"visitor_runs\":" + Inst.delta(instCountersBefore, instCountersAfter, "visitor_runs")));
                }

                if (instSyntaxSum == null) {
                    instSyntaxSum = new java.util.LinkedHashMap<>();
                }
                for (Map.Entry<String, Long> entry : instCountersAfter.entrySet()) {
                    Long prev = instSyntaxSum.get(entry.getKey());
                    instSyntaxSum.put(entry.getKey(),
                            (prev == null ? 0L : prev.longValue())
                                    + Inst.delta(instCountersBefore, instCountersAfter, entry.getKey()));
                }
            }

            filesDetails.add(new FileDetails(filePath, edgeAdder.getNameResEdges(), syntax));
            System.out.println("Processed: " + new File(filePath).getName() + " (" + edgeAdder.getNameResEdges().size() + " edges)");
        }

        if (instOn) {
            Inst.emitDur("jdt.edges", Inst.runScope(), instEdgesTotal,
                    Inst.sideAttrs(side, ",\"files\":" + javaFiles.size()
                            + ",\"edges_added\":" + instEdgesSum
                            + ",\"simple_names\":" + instSimpleNamesSum
                            + ",\"edges_total\":" + edgeAdder.edgeCount()));

            StringBuilder instSyntaxAttrs = new StringBuilder(",\"files\":" + javaFiles.size());
            if (instSyntaxSum != null) {
                for (Map.Entry<String, Long> entry : instSyntaxSum.entrySet()) {
                    instSyntaxAttrs.append(",").append(Inst.q(entry.getKey()))
                            .append(":").append(entry.getValue());
                }
            }
            Inst.emitDur("jdt.syntax", Inst.runScope(), instSyntaxTotal,
                    Inst.sideAttrs(side, instSyntaxAttrs.toString()));
        }
        
        FilesResult res = new FilesResult();
        res.filesDetails = filesDetails;
        res.fakeNodeIds = edgeAdder.getFakeNodeUids();

        return res;
        } finally {
            logWithTimestamp("processFiles: end");
        }
    }
    
    private static void assignDFSIds(Map<String, Object> node, int[] idCounter) {
        assignDFSIds(node, idCounter, true);
    }

    private static void assignDFSIds(Map<String, Object> node, int[] idCounter, boolean rootCall) {
        if (rootCall) {
            logWithTimestamp("assignDFSIds: start");
        }
        try {
        if (node == null) {
            return;
        }
        
        // Only assign ID if not already assigned
        if (!node.containsKey("id")) {
            node.put("id", idCounter[0]++);
        }
        
        // Add nodeClass if not present
        if (!node.containsKey("nodeClass")) {
            node.put("nodeClass", "Structural");
        }
        
        // Add uniqueId if not present (random positive 64-bit number)
        if (!node.containsKey("uniqueId")) {
            Random random = new Random();
            // Generate a positive random long by clearing the sign bit
            // This gives us a random number in the range [0, Long.MAX_VALUE]
            long uniqueId = random.nextLong() & Long.MAX_VALUE;
            node.put("uniqueId", uniqueId);
        }
        
        // Recursively assign IDs to children in DFS order
        Object childrenObj = node.get("children");
        if (childrenObj instanceof List) {
            List<?> children = (List<?>) childrenObj;
            for (Object child : children) {
                if (child instanceof Map) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> childMap = (Map<String, Object>) child;
                    // Recursively process this child completely before moving to next sibling
                    assignDFSIds(childMap, idCounter, false);
                }
            }
        }
        } finally {
            if (rootCall) {
                logWithTimestamp("assignDFSIds: end");
            }
        }
    }
}