---
title: "LLM RL 后训练中的 Score Centering 推导"
description: "从 log-derivative trick 出发，严格推导 score function 零均值性质、最优方差基线与 token 级 softmax 中心化。"
pubDate: 2026-11-20
updatedDate: 2026-12-01
folder: llm-rl
maturity: evergreen
tags:
  - llm
  - rl
  - rlvr
  - theory
aliases:
  - score-centering
  - Score Centering
paperRef:
  title: "Variance-Reduced Policy Gradients for Verifiable Reasoning"
  authors: "Z. Lin et al."
  venue: "NeurIPS"
  year: 2026
  url: "https://arxiv.org/abs/2601.00001"
lang: zh
---

> [!info] 笔记定位
> 本文是 [[post-training-alignment-notes|大模型后训练与强化学习对齐笔记]] 的数学补充，集中推导为什么任意仅依赖上下文 $x$ 的基线 $b(x)$ 都不会改变策略梯度的期望，以及它在 token 级 softmax 梯度中的具体形态。

## 1. 记号与 Log-Derivative Trick

设语言模型参数为 $\theta$，给定输入提示 $x$，生成序列 $y = (y_1, \dots, y_T)$ 的自回归概率为：

$$
\pi_\theta(y \mid x) = \prod_{t=1}^{T} \pi_\theta(y_t \mid x, y_{<t})
$$

对目标函数 $J(\theta) = \E_{y \sim \pi_\theta(\cdot \mid x)}[R(x, y)]$ 求梯度，利用恒等式 $\nabla_\theta \pi_\theta(y \mid x) = \pi_\theta(y \mid x) \nabla_\theta \log \pi_\theta(y \mid x)$：

$$
\nabla_\theta J(\theta) = \E_{y \sim \pi_\theta(\cdot \mid x)} \Big[ R(x, y)\, \underbrace{\nabla_\theta \log \pi_\theta(y \mid x)}_{s_\theta(y \mid x)} \Big]
$$

其中 $s_\theta(y \mid x) \triangleq \nabla_\theta \log \pi_\theta(y \mid x)$ 称为 **score function**。

## 2. Score Function 的零均值性质

> [!theorem] 性质（Score Zero-Mean Identity）
> 在常规正则性条件（求和/积分与微分可交换）下，score function 在当前策略分布下的期望恒为零：
> $$
> \E_{y \sim \pi_\theta(\cdot \mid x)} \left[ \nabla_\theta \log \pi_\theta(y \mid x) \right] = \sum_{y} \pi_\theta(y \mid x) \frac{\nabla_\theta \pi_\theta(y \mid x)}{\pi_\theta(y \mid x)} = \nabla_\theta \sum_{y} \pi_\theta(y \mid x) = \nabla_\theta 1 = 0
> $$

由该性质立即推得：对于任意不依赖于采样结果 $y$ 的基线函数 $b(x)$，都有：

$$
\E_{y \sim \pi_\theta(\cdot \mid x)} \big[ (R(x, y) - b(x))\, s_\theta(y \mid x) \big] = \nabla_\theta J(\theta)
$$

也就是说，**减去 $b(x)$ 严格保持无偏性**，但能大幅改变蒙特卡洛梯度估计量的方差。

## 3. Token 级 Softmax 验证

考察第 $t$ 步词表 logits $z_t \in \R^{|V|}$ 与 softmax 概率 $p_t = \operatorname{softmax}(z_t)$。对单一 token $y_t$ 的对数概率求导得：

$$
\frac{\partial \log \pi_\theta(y_t \mid h_t)}{\partial z_t} = e_{y_t} - p_t
$$

显然在 $y_t \sim p_t$ 下，其期望为 $\E_{y_t \sim p_t}[e_{y_t} - p_t] = p_t - p_t = 0$。下面用一小段 PyTorch 代码数值验证该零均值恒等式与基线方差缩减效果：

```python
import torch
import torch.nn.functional as F

torch.manual_seed(42)
vocab_size = 16
logits = torch.randn(vocab_size, requires_grad=True)
probs = F.softmax(logits, dim=-1)

# Exact expectation of score vector wrt logits: sum_v p_v * (e_v - p) == 0
eye = torch.eye(vocab_size)
scores = eye - probs.unsqueeze(0)
expected_score = (probs.unsqueeze(1) * scores).sum(dim=0)
assert torch.allclose(expected_score, torch.zeros_like(expected_score), atol=1e-6)

# Compare gradient variance with and without optimal baseline
rewards = torch.randn(vocab_size) + 5.0
score_norm_sq = (scores ** 2).sum(dim=-1)
b_opt = (probs * rewards * score_norm_sq).sum() / (probs * score_norm_sq).sum()
var_raw = (probs * ((rewards - 0.0) ** 2) * score_norm_sq).sum()
var_opt = (probs * ((rewards - b_opt) ** 2) * score_norm_sq).sum()
print(f"raw={var_raw:.3f}, optimal_baseline={var_opt:.3f}")
```

## 4. 最小方差基线 vs 组内均值

最小化 $\E[\|(R - b) s_\theta\|^2]$ 可解析求得最优标量基线[^1]：

$$
b^*(x) = \frac{\E_{y \sim \pi_\theta}\!\left[ R(x, y)\, \|s_\theta(y \mid x)\|^2 \right]}{\E_{y \sim \pi_\theta}\!\left[ \|s_\theta(y \mid x)\|^2 \right]}
$$

> [!warning] 注意区别
> 实践中常用的组内奖励均值 $\bar{R} = \frac{1}{G}\sum_i R_i$ 仅当 $\|s_\theta(y \mid x)\|^2$ 与 $R(x, y)$ 近似不相关时才接近 $b^*(x)$。当长回答与短回答的奖励显著相关时，序列长度会导致 $\|s_\theta\|^2$ 方差剧增，需要结合 token 级归一化或长度加权修正。

在系统实现层面，如何高效并行计算组内 log-prob 与缓存 KV-Cache 可进一步参考 [[systems-reading-log|ML Systems 与推理引擎阅读日志]]；关于直觉建模的思考可见 [[on-research-taste|关于科研品味与问题选择]]。

[^1]: 若奖励 $R$ 与 score 范数平方独立，则 $b^*(x)$ 退化为精确的期望奖励 $\E[R(x, y)]$。
