---
name: mammal
description: Checks whether the chosen object is a mammal.
scopeMode: task
model: local:swift-qwen4-35b-a3b-basalt
selfImprovement: true
labels:
- value: pass
  description: The chosen object is a mammal.
  score: 1
- value: fail
  description: The chosen object is not a mammal.
  score: 0
passingScore: 1
samplingRate: 100
---
Return `pass` when the chosen object is a mammal. Otherwise return `fail`.
