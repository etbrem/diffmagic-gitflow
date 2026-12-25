import java.io.File;
import java.lang.reflect.Method;

/** Invoke patched Main.filesBaseDir() via reflection (actual consumer bytecode). */
public class MainFilesBaseProbe {
    public static void main(String[] args) throws Exception {
        Method filesBaseDir = Main.class.getDeclaredMethod("filesBaseDir");
        filesBaseDir.setAccessible(true);
        String base = (String) filesBaseDir.invoke(null);

        if ("expect-legacy".equals(args[0])) {
            String legacyRel =
                    ".." + File.separator + ".." + File.separator
                            + "difftastic" + File.separator + "Files" + File.separator;
            File want = new File(legacyRel).getCanonicalFile();
            File got = new File(base).getCanonicalFile();
            if (!got.equals(want)) {
                throw new IllegalStateException("unexpected legacy base: got=" + got + " want=" + want);
            }
            return;
        }

        String expected = System.getenv("FILES_DIR");
        if (expected == null || expected.isEmpty()) {
            throw new IllegalStateException("FILES_DIR required for env probe");
        }
        File want = new File(expected).getCanonicalFile();
        File got = new File(base).getCanonicalFile();
        if (!got.equals(want)) {
            throw new IllegalStateException("unexpected base: got=" + got + " want=" + want);
        }
    }
}