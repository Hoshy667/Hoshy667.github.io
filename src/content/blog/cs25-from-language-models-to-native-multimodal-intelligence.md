---
title: "CS25：From Language Models to Native Multimodal Intelligence"
description: "CS25 课程学习笔记：从语言模型到原生多模态智能，梳理 Chameleon、Transfusion、Mixture-of-Transformers 以及多模态理解与生成迁移问题。"
pubDate: 2026-12-11
category: research
tags:
  - multimodal
  - cs25
  - omni-model
aliases:
  - CS25：From Language Models to Native Multimodal Intelligence
  - CS25 原生多模态智能
lang: zh
toc: true
featured: false
pinned: false
---

> 但另一方面，假设我们拿一个全模态（Omni）模型，在非文本模态上进一步训练它的生成能力，目前几乎没有研究表明这会对理解能力带来正向迁移。换句通俗的话说，即使我们投入大量 token 预算去训练模型的图像生成能力，也未必能提升它在图像理解任务上的表现——这是一个非常耐人寻味的现象。
>
> 与此相关的一件事发生在去年：加州大学伯克利分校的 Sergey Levine 教授也在自己的推特上发帖提到，令人费解的是，语言模型能够仅通过“下一个 token 预测”（next-token prediction）就习得如此惊人的能力；但反观视频模型，做“下一帧预测”（next-frame prediction）却很难让模型变得强大得多。这是学界观察到的一个很有意思的现象，目前已有几种偏直觉性的解释（其中一部分也写在 Sergey 的原帖里）：
>
> 一种假说是，语言在本质上与其他模态截然不同——它是人类认知的高度压缩抽象。因此，当我们对语言做 next-token prediction 训练时，本质上已经在直接学习人类的推理过程，而且文本中的许多词汇本身就隐含着我们将要采取的行动。相比之下，图像和视频只是感官数据，它们并非人类对世界的主观诠释，而是对物理世界的被动观测。因此，在它们上面进行训练所带来的效果，与在语言上训练截然不同。
>
> 此外，图像和视频的损失函数地形（loss landscape）也更加复杂。已有实验表明，即便生成的图像或视频在人类看来效果仍不理想，它们的损失值却可能已经显得相当不错了；因此，为图像和视频设计合适的损失地形要困难得多。除此之外还有其他假说，例如从真实世界本身来看，下一帧预测存在极高的信息冗余——相邻视频帧之间充斥着大量重复内容，这也可能是导致这一现象的原因之一。
>
> 总体而言，这是一个非常值得牢记的有趣现象。它或许也在提醒我们：尽管将大语言模型的经验迁移到多模态建模上已经取得了诸多成功，但这很可能还远不是终点——在多模态模型领域，仍有许多更加根本的问题亟待解决。

---

最近在跟着师兄做多模态理解任务，所以找了一些课程帮助自己快速了解和入门。

![Language Models 架构与能力概览](/images/blog/cs25-native-multimodal/01-language-models.webp)

**两个关键的研究问题：**

1. 如何使它们（omni models）能够生成非文本模态？
2. 在理解和生成时，非文本模态之间是否存在可能的迁移？

## 一、Chameleon 系列

![Chameleon 系列示意图 1](/images/blog/cs25-native-multimodal/02-chameleon-1.webp)

**假设**：我们可以将每一种模态都进行分词并转换成离散的 token 吗？

![Chameleon 系列示意图 2](/images/blog/cs25-native-multimodal/03-chameleon-2.webp)

## 二、Transfusion

![Transfusion 示意图 1](/images/blog/cs25-native-multimodal/04-transfusion-1.webp)

无缝统一了自回归、next token prediction、扩散目标

![Transfusion 示意图 2](/images/blog/cs25-native-multimodal/05-transfusion-2.webp)

![Transfusion 示意图 3](/images/blog/cs25-native-multimodal/06-transfusion-3.webp)

## 三、Mixture-of-Transformers

![Mixture-of-Transformers 示意图 1](/images/blog/cs25-native-multimodal/07-mot-1.webp)

![Mixture-of-Transformers 示意图 2](/images/blog/cs25-native-multimodal/08-mot-2.webp)

## 四、生成与理解是否相互促进

![多模态理解与生成之间的迁移](/images/blog/cs25-native-multimodal/09-transfer-understanding-generation.webp)

## 五、总结

![总结示意图 1](/images/blog/cs25-native-multimodal/10-summary-1.webp)

![总结示意图 2](/images/blog/cs25-native-multimodal/11-summary-2.webp)

![Sergey Levine 关于语言与视频预测差异的观点](/images/blog/cs25-native-multimodal/12-sergey-levine-transfer.webp)
