---
title: "大模型后训练与 RLVR 对齐机制笔记"
description: "从策略梯度、可验证奖励（RLVR）到方差缩减，梳理大语言模型推理能力涌现背后的优化直觉。"
pubDate: 2026-11-15
updatedDate: 2026-11-28
category: research
series: "LLM Post-Training"
tags:
  - llm
  - rl
  - alignment
aliases:
  - post-training-notes
  - RLVR 对齐笔记
lang: zh
featured: true
---

> [!abstract] 核心要点
> 近年来，基于可验证奖励的强化学习（RLVR）在数学与代码推理任务上展现出显著的测试时扩展收益。理解这一过程的关键不在于堆砌启发式技巧，而在于回到**优势估计（Advantage Estimation）**、**分布偏移（Off-policy Mismatch）**与**梯度方差控制**三个基本问题。

## 1. 从 SFT 到 RLVR 的范式迁移

监督微调（SFT）本质上是在专家轨迹上最小化前向 KL 散度，即对给定答案最大化对数似然；然而在长链条推理任务中，模型更需要学会**在自身采样分布上区分正确与错误路径**。

设策略为 $\pi_\theta(y \mid x)$，给定提示词 $x$ 与二值可验证奖励 $r(x, y) \in \{0, 1\}$，带 KL 正则的强化学习目标可写为：

$$
J(\theta) = \E_{x \sim \mathcal{D},\, y \sim \pi_\theta(\cdot \mid x)} \left[ r(x, y) - \beta \, \KL\!\left(\pi_\theta(\cdot \mid x) \,\|\, \pi_{\text{ref}}(\cdot \mid x)\right) \right]
$$

当采样采用组内多轨迹对比（如 GRPO / RLOO）时，无需维护庞大的独立 Critic 网络，即可利用组内统计量构造低方差基线[^1]。更细致的零均值得分性质与方差最优性证明见思考笔记 [[score-centering-derivation|策略梯度中的 Score Centering 推导]]。

## 2. 组内优势估计与方差直觉

对同一问题 $x$ 独立采样 $G$ 条完整回答 $\{y_1, \dots, y_G\}$，记对应的组内中心化优势为：

$$
\hat{A}_i = r(x, y_i) - \frac{1}{G - 1} \sum_{j \neq i} r(x, y_j)
$$

相比直接除以组内标准差，leave-one-out（RLOO）中心化在保持**严格无偏**的同时，避免了当组内奖励方差极小时梯度被意外放大的现象：

```python
import torch

def compute_rloo_advantage(rewards: torch.Tensor) -> torch.Tensor:
    """Compute unbiased Leave-One-Out centered advantages for shape [batch, G]."""
    group_size = rewards.shape[-1]
    if group_size <= 1:
        return torch.zeros_like(rewards)
    sum_r = rewards.sum(dim=-1, keepdim=True)
    baseline = (sum_r - rewards) / (group_size - 1)
    return rewards - baseline
```

> [!warning] 工程实践中的隐性偏差
> 在大规模分布式异步训练中，推理引擎（如 vLLM / SGLang）与训练引擎（如 FSDP / Megatron）的算子精度与 kernel 实现差异会引入微妙的**训练-推理概率失配**，导致重要性采样比率 $\rho_t = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\text{old}}(a_t \mid s_t)}$ 偏离 $1$。相关系统排查记录可参考 [[systems-reading-log|ML Systems 与推理引擎阅读日志]]。

## 3. 探索、熵坍缩与问题选择

RLVR 训练中一个反复出现的现象是**策略熵过快坍缩**：一旦模型在部分中等难度样本上找到稳定的解题模板，策略熵迅速下降，后续探索空间变窄。实践中常通过以下手段维持健康探索：

1. 放宽 clip-high 上界，允许低概率但高回报的探索 token 获得正向更新；
2. 过滤掉组内全对（$r_i \equiv 1$）或全错（$r_i \equiv 0$）的零优势样本，提升有效梯度信噪比；
3. 关注 ==长程信用分配（Credit Assignment）==——并非一条正确轨迹中的每个 token 都同等重要，关键转折步骤（如自我验证与回溯）承载了主要的信息增益[^2]。

关于如何在快速演进的大模型浪潮中沉淀经得起时间检验的问题意识，我在 [[on-research-taste|关于科研品味与问题选择]] 中做了进一步反思。

[^1]: 相比 PPO 需要额外训练与 Policy 等规模的 Value Model，无 Critic 的组内基线显著降低了显存占用与价值函数冷启动偏差。
[^2]: 这一观察也启发了按 token 熵或步骤结构进行分层信用分配的一系列后续研究。
