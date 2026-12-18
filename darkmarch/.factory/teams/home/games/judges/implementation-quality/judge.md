---
name: implementation-quality
description: Checks that implementation work is focused and includes test evidence.
agents:
  - coder
labels:
  - value: pass
    description: The change is focused and includes test evidence.
    score: 1
  - value: fail
    description: The change is unfocused or lacks test evidence.
    score: 0
passingScore: 1
samplingRate: 100
---
Return `pass` when the implementation is focused on the request and includes evidence that it was tested. Otherwise return `fail` and identify the missing focus or test evidence.
