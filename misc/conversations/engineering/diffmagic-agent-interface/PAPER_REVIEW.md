# Diffmagic paper review and API implications

## Paper identity

Noam Har-Tuv, Cynthia Richey, Chandrakana Nandi, Hila Peleg. “What Led to this Change? Organizing Code Diffs Using Semantic Information.” 2026 IEEE Symposium on Visual Languages and Human-Centric Computing (VL/HCC 2026). DOI: [10.1109/VL/HCC71707.2026.11772771](https://doi.org/10.1109/VL/HCC71707.2026.11772771).

Full paper: [diffmagic-vlhcc26.pdf](https://cnandi.com/docs/vlhcc26-cr.pdf). IEEE record: [IEEE Xplore](https://ieeexplore.ieee.org/abstract/document/11772771). Technion publication record: [Technion CRIS](https://cris.technion.ac.il/en/publications/what-led-to-this-change-organizing-code-diffs-using-semantic-info/).

The full PDF was retrieved and inspected for this design.

## What Diffmagic contributes

The central premise is that, under a compiling-commit assumption, changes to definitions cause corresponding changes to uses. Definition/use relationships recovered through compiler-front-end name resolution can organize related edits into change batches with a shared root cause.

The paper describes this pipeline:

1. Run structural diffing (Difftastic) to align unchanged syntax-tree nodes and mark novel nodes.
2. For novel name nodes on each side, use JDT name resolution to connect uses to definitions.
3. Retain causality-graph edges whose targets are also novel.
4. Add parallel edges to preserve use-definition relationships when the changed node is a different subnode of an aligned structural node. Examples include method arguments to parameters, inherited methods to parent/interface methods, and constructor names to class names.
5. Compute connected components separately on LHS and RHS.
6. Pair components across sides when novel nodes are children of aligned unchanged syntax-tree nodes; use sink/pairing conditions to classify addition, deletion or rename/substitution.
7. Compute a causality score for each node by counting how many nodes it can reach in the causality graph. Sort batch changes by this score; the highest-scoring change is marked as likely source, with tie handling.
8. Use the likely source to construct the batch display name.

The paper explicitly distinguishes Diffmagic from behavior analysis: it organizes source-level changes and does not reason about runtime behavior. The implementation is Java-specific (JDT), although the core idea may generalize to statically typed languages with suitable compiler front ends.

## Features motivated by the paper

### 1. Change-batch briefing

The primary unit is a change batch: a group of changes sharing a root cause. A briefing should summarize batches, not merely count changed files or AST edits.

### 2. Likely source and causal ordering

The likely source is not the first item or a guessed declaration. It is the highest-scoring change under the paper's reachability-based causality score, with defined tie behavior. If Gitflow's persisted output contains this, expose it. If not, inspect the original implementation and determine whether the score can be reproduced exactly from persisted graph data. Never substitute arbitrary ordering.

### 3. Member-level navigation

A batch contains multiple changes/hunks. Agents should inspect all members, ordered by the existing causality score, while preserving their file/line locations for source display.

### 4. Cross-file and cross-location grouping

A batch can connect changes far apart in one file or across files. Return every participating file and range, not only one bounding box.

### 5. Miscellaneous changes

The paper's interface has Show All, categorized change batches, and Miscellaneous for diff hunks not assigned to a batch. The paper reports users used Miscellaneous to ensure they did not miss unbatched changes. The agent API must expose unassigned changes rather than treat them as absent.

### 6. Semantic and textual views together

The UI filters to a selected batch but retains context and marks nearby changes from other batches or Miscellaneous differently. Preserve the distinction between semantic batch membership and a whole textual hunk or line.

## What the paper does not justify

- Behavioral equivalence or behavioral impact.
- Assuming every edit belongs to a batch; Miscellaneous is explicit.
- Inferring root cause from source order, file order, name similarity or component-list order.
- Treating arbitrary structural edges as causal; the graph has specific name-resolution and parallel-edge rules.
- Assuming whole-project analysis. The approach runs the compiler front end on changed files and relies on error recovery and the compiling-commit assumption.
- Assuming all external definitions resolve when unchanged files are absent from analysis inputs.
- General support for dynamically typed languages without concrete definition sites.
- Treating the report as a semantic commit-message generator. The paper's purpose is to partition and present diffs for inspection.

## API implications

1. Call records "batches" only after confirming Gitflow diff_components correspond to the paper's final batches.
2. Surface likely source, score and ordered members if present in the implementation.
3. Include miscellaneous/unbatched changes and coverage.
4. Preserve node/range membership precisely; multiple batches can touch the same textual line.
5. Do not describe a batch as business intent. "Method rename with N associated use-site changes" may be supported; "this improves performance" is not.
6. Every explanation must link to source-level evidence.

## Relevant sections

- Abstract and motivation: pp. 1–2.
- Batch UI, likely source and miscellaneous: pp. 2–3.
- Causality graph construction: Section IV.A.
- Batching and cross-side pairing: Section IV.B.
- Causality scores and likely source: Section IV.C.
- Language limitations: Section IV.D.
- User study and interaction patterns: Sections V–VI.

This review is a design summary, not a substitute for checking the current source implementation.
