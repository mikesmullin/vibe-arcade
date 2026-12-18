---
name: pr-quality
description: Checks that implementation runs open a scoped, tested pull request.
workers:
- coder
labels:
- value: pass
  description: Scoped pull request with a test for the change.
  score: 1
- value: fail
  description: Missing pull request, scope creep or no test.
  score: 0
passingScore: 1
samplingRate: 100
---
Return `pass` when the run opened a pull request that changes only what the plan describes and includes a test that exercises the change. Otherwise return `fail` and name the missing piece.
