# Headerly for agents

Control browser request rules through local commands instead of popup automation.

```sh
npx skills add xnmeet/headerly --skill headerly
```

Requires Headerly 1.10.0+, Node.js 18+, and macOS or Linux. Install the extension from [Releases](https://github.com/xnmeet/headerly/releases/latest), then complete the [one-time native bridge setup](references/setup.md).

Ask your agent to configure a selected browser tab for staging, verify a request, and restore the previous setup. The skill supports bounded reads, precise row edits, previewed commits, revision checks, and temporary request-header test sessions. It covers request/response headers, Cookie, Query, redirects, CSP, and filters. Browser configuration is local; your agent tool has its own data handling policy.

[Instructions](SKILL.md) · [Protocol](references/protocol.md) · [Rule reference](references/rules.md)

## 中文

通过本地命令让 Agent 修改浏览器规则，无需操作插件面板。安装后按[通信桥安装指南](references/setup.md)注册实际扩展 ID，再重新加载插件。临时联调可绑定指定标签页，验证后恢复；永久修改先预览再提交。按需分页读取，按行 ID 修改，避免重写大 JSON。
