# shadcn/ui 来源与本地适配

Headerly 1.1.0 使用官方 shadcn/ui `new-york-v4` 注册表中的源码：
https://ui.shadcn.com/r/styles/new-york-v4/{component}.json

组件：button、input、checkbox、switch、dropdown-menu、select、dialog、tooltip、badge、textarea、sonner。

源码保存于 `src/components/ui/`。本地适配包括将 cn 与组件导入路径指向项目别名，以及 Sonner 固定浅色主题、移除 Next.js theme provider。移除组件的 focus 边框与 ring 类，全局主题改用轻微明度反馈。产品尺寸通过使用处的 className 调整；Nothing 配色与大圆角通过主题变量设置。Checkbox 增加半选横线；再生成脚本保留该适配。交互行为使用 Radix primitives。

可复现获取脚本：`node scripts/shadcn-patch.cjs | apply_patch`。重新获取前应先审阅上游变化，避免覆盖本地适配。

shadcn/ui 以 MIT 许可证发布，Copyright (c) 2023 shadcn。
许可证全文与运行时依赖声明随扩展分发，见 `outputs/extension/THIRD_PARTY_LICENSES.txt`。
