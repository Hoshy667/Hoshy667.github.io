---
title: "ML Systems 与大模型推理引擎阅读日志"
description: "梳理 vLLM / PagedAttention、FlashAttention 与 RL 后训练系统（veRL / NCCL）的源码阅读进度与核心机制对比。"
pubDate: 2026-10-12
updatedDate: 2026-11-25
folder: reading-notes
maturity: budding
tags:
  - systems
  - llm
  - reading
aliases:
  - systems-reading
  - 推理系统阅读日志
lang: zh
---

> [!info] 持续更新说明
> 这是一篇长期维护的阅读索引，记录我在大模型推理加速、显存管理与分布式 RL 后训练系统方向的核心论文和开源代码拆解。算法侧背景可联动阅读 [[post-training-alignment-notes|大模型后训练与强化学习对齐笔记]] 与 [[score-centering-derivation|Score Centering 推导]]。

## 1. 核心系统机制横向对比

| 系统 / 算子 | 核心瓶颈 | 关键设计抽象 | 主要收益 |
| :--- | :--- | :--- | :--- |
| **FlashAttention-2/3** | HBM 带宽受限（Memory-bound） | 分块 Tiling + Online Softmax + Warp 级异步流水 | 避免 $O(N^2)$ 注意力矩阵写回 HBM，2–4× 吞吐提升 |
| **vLLM / PagedAttention** | KV-Cache 碎片化浪费显存 | 操作系统虚拟内存分页式块表（Block Table） | 显存利用率接近 96%，支持 Prefix Caching |
| **NCCL Ring / Tree AllReduce** | 多机多卡通信延迟与带宽 | NVLink 拓扑感知 + 通信计算重叠（Overlap） | 支撑千卡级数据/张量并行稳定扩展 |
| **veRL / HybridEngine** | RLHF 中 Actor 推理与训练权重切换开销 | 3D 并行 Resharding + 共享显存池 | 显著缩短 Rollout 与 Policy Update 切换延迟 |

## 2. 源码与论文阅读清单

- [x] **FlashAttention** — 完整手推 Online Softmax 分块数值稳定性更新公式
- [x] **nano-vllm / vLLM Scheduler** — 梳理 Continuous Batching、Prefill/Decode 分离与 Block Manager 分配逻辑
- [x] **NCCL 集合通信原语** — 整理 AllReduce、ReduceScatter、AllGather 在 ZeRO-3 / FSDP 中的通信量下界
- [ ] **训练-推理数值一致性排查** — 对比 BF16 TensorCore 归约顺序对 RLVR 重要性采样比率的影响
- [ ] **Speculative Decoding & Tree Attention** — 验证草稿模型与目标模型在长推理链上的加速比边界

## 3. KV-Cache 显存估算速查

对层数 $L$、KV 头数 $H_{\text{kv}}$、单头维度 $d$、序列长度 $S$、批次大小 $B$ 的 BF16 模型（每元素 2 字节，Key + Value 各一份）：

$$
\text{Memory}_{\text{KV}} = 2 \times 2 \times B \times S \times L \times H_{\text{kv}} \times d \;\text{bytes}
$$

> [!tip] 快速心算经验
> 使用 GQA（Grouped-Query Attention）将 $H_{\text{kv}}$ 压缩 4–8 倍后，长上下文推理的显存瓶颈会从 KV-Cache 逐步转移回 Prefill 阶段的算力与通信带宽；在设计后训练 rollout 调度时，应优先保证批内最长序列均衡分桶，避免长尾空转。
