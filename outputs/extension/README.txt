Headerly 1.3.1 · React + shadcn/ui

安装
1. 解压 Headerly-1.3.1.zip。
2. Chrome 打开 chrome://extensions；Edge 打开 edge://extensions。
3. 开启开发者模式，点击“加载已解压的扩展程序”。
4. 选择本文件所在的 extension 文件夹。
5. 固定工具栏中的 Headerly 图标。打开 HTTP / HTTPS 网页，点击图标。

最快使用
填写 Header 名称和值，按 Enter。应用成功后，对后续网络请求生效。
原页面需自行刷新。右上角开关可以暂停全部修改。

功能
请求头 / 响应头；设置、追加、移除；行开关和分区全选 / 半选；备注与删除撤销。
包含 / 排除 URL、方法、资源类型过滤；真实当前标签页绑定。
左侧悬浮胶囊快速切换、新建、复制、重命名和删除；Headerly JSON 导入导出。
名称支持自定义下拉、输入筛选和键盘选择。历史最多 6 个，按 LRU 淘汰；
名称框失焦、按 Enter 或选择历史项时记录，大小写不敏感去重，请求头与响应头共用。仅本地保存名称。
导入后暂停，导出清除敏感值，不支持 ModHeader JSON。

数据
普通配置只保存在本机。Authorization、Cookie、名字含 Token / API Key / Secret
的值只保留在当前浏览器会话，重启后清空并停用对应行；自定义名称不一定被识别。
关闭绑定的标签页会自动暂停该配置，避免意外扩大作用范围。
没有数据上传、分析上报、远程代码或内容脚本。

权限
storage 保存配置；declarativeNetRequestWithHostAccess 执行规则。
HTTP / HTTPS 网站访问权限支持默认全站修改及跨域请求。

边界
Chrome / Edge Manifest V3，实际验证为 Chromium 145；最低声明 Chrome 120。
浏览器受保护页面不生效。缓存或 Service Worker 返回的内容可能不经过网络。
请求头追加受浏览器白名单限制；不支持时保留旧规则并显示原因。
URL 支持 * 通配符，域名转小写，路径大小写敏感；匹配全站请写 https://example.com/*。
普通配置在浏览器启动后台初始化后恢复，未提交的草稿不会自动应用。
此包为可运行扩展，非 UI 原型；尚未发布到扩展商店。
