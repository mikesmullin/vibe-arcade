---
name: inanimate
description: Checks whether the chosen object is inanimate.
scopeMode: task
model: local:swift-qwen4-35b-a3b-basalt
selfImprovement: true
labels:
- value: pass
  description: The chosen object is inanimate.
  score: 1
- value: fail
  description: The chosen object is not inanimate.
  score: 0
passingScore: 1
samplingRate: 100
---
Return `pass` when the chosen object is inanimate. Otherwise return `fail`.
