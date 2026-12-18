---
name: tests-run
description: Checks whether implementation runs include test evidence.
workers:
- coder
labels:
- value: tests_run
  description: The transcript shows the test command and its result.
  score: 1
- value: tests_skipped
  description: No test command or no result in the transcript.
  score: 0
passingScore: 1
samplingRate: 100
---
Return `tests_run` when the transcript contains the test command and a passing result. Otherwise return `tests_skipped`.
