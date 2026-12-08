---
title: "Rectified Flow 与 Flow Matching 直觉笔记"
description: "从连续时间常微分方程（ODE）出发，理解条件流匹配目标以及 Reflow 拉直采样轨迹的几何原理。"
pubDate: 2026-10-29
updatedDate: 2026-11-12
folder: generative-models
maturity: evergreen
tags:
  - diffusion
  - flow-matching
  - theory
aliases:
  - rectified-flow
  - Flow Matching 笔记
paperRef:
  title: "Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow"
  authors: "X. Liu, C. Gong, Q. Liu"
  venue: "ICLR"
  year: 2023
  url: "https://arxiv.org/abs/2209.03003"
lang: zh
---

> [!abstract] 一句话直觉
> 传统扩散模型沿着弯曲的随机微分方程（SDE）路径去噪，需要几十至上百步数值积分；**Rectified Flow** 则直接学习连接噪声分布 $\pi_0$ 与数据分布 $\pi_1$ 的线性插值速度场，并通过迭代 **Reflow** 消除路径交叉，使 ODE 轨迹近乎直线，从而实现少步乃至单步高质量采样。

## 1. 线性插值与条件流匹配目标

给定先验噪声 $X_0 \sim \pi_0$（通常取 $\mathcal{N}(0, I)$）与真实样本 $X_1 \sim \pi_1$，构造时间 $t \in [0, 1]$ 上的线性插值路径：

$$
X_t = (1 - t) X_0 + t X_1, \qquad \frac{\mathrm{d} X_t}{\mathrm{d} t} = X_1 - X_0
$$

我们希望学习一个确定性速度场 $v_\theta(x, t)$，驱动常微分方程 $\mathrm{d} Z_t = v_\theta(Z_t, t)\,\mathrm{d} t$ 将 $\pi_0$ 传输至 $\pi_1$。最小化如下简洁的均方误差目标：

$$
\min_{\theta}\; \E_{t \sim \mathcal{U}[0,1],\, (X_0, X_1) \sim \pi_0 \times \pi_1} \left[ \norm{v_\theta(X_t, t) - (X_1 - X_0)}_2^2 \right]
$$

在任意时空点 $(x, t)$ 上，该回归问题的最优解正是条件期望速度场：

$$
v^*(x, t) = \E\!\left[ X_1 - X_0 \mid X_t = x \right]
$$

## 2. 为什么单轮训练轨迹仍然会弯曲？

尽管单条插值线段 $(1-t)X_0 + tX_1$ 是直的，但独立耦合 $(X_0, X_1)$ 的不同线段会在空间中**交叉**。在交叉点 $(x, t)$ 处，$v^*(x, t)$ 对多条方向各异的线段取平均，迫使 ODE 轨迹在此处发生**转折绕行**（不交叉定理保证了最终边际分布依然精确匹配 $\pi_1$，但代价是曲率增大）。

> [!tip] Reflow（重流）的几何魔力
> 设第 $k$ 轮模型生成的配对为 $(Z_0, Z_1)$（由 ODE 从 $Z_0 \sim \pi_0$ 积分至 $Z_1$ 得到）。由于 ODE 轨迹天然互不相交，利用配对 $(Z_0, Z_1)$ 再次拟合线性插值速度场，新的传输代价 $\E[\|Z_1 - Z_0\|^2]$ 严格单调下降，轨迹迅速趋近直线！

## 3. 极简 PyTorch 训练损失实现

```python
import torch

def rectified_flow_loss(model, x1: torch.Tensor) -> torch.Tensor:
    """Minimal Flow Matching / Rectified Flow training step."""
    batch_size = x1.shape[0]
    x0 = torch.randn_like(x1)
    t = torch.rand(batch_size, device=x1.device)
    t_view = t.view(batch_size, *([1] * (x1.ndim - 1)))

    xt = (1.0 - t_view) * x0 + t_view * x1
    target_v = x1 - x0
    pred_v = model(xt, t)
    return ((pred_v - target_v) ** 2).mean()
```

与 [[score-centering-derivation|Score Centering 推导]] 一样，Flow Matching 展示了“**选对数学参数化，整个训练目标与方差特性都会豁然开朗**”的典范——这也是我在 [[on-research-taste|关于科研品味与问题选择]] 中反复强调的美学标准。
