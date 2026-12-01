# 成都初中英语学习小径（iPad PWA）

## 部署
PWA 必须通过 HTTPS 或 localhost 运行，不能只在 iPad“文件”中双击 index.html。
1. 将整个文件夹上传到 GitHub Pages、Cloudflare Pages 或 Netlify。
2. 用 iPad Safari 打开部署地址。
3. 点 Safari“分享”→“添加到主屏幕”。
4. 首次在线打开一次后，题库和程序将缓存，可离线使用。

## 本地测试
电脑进入项目目录后运行：`python3 -m http.server 8080`，浏览器打开 `http://localhost:8080`。

## 数据
学习记录保存在 iPad Safari 的 localStorage 中。设置页可导出/导入备份。删除 Safari 网站数据会清空本地记录。

## 题库
`data/bank.json` 已覆盖七下、八上 Unit 1-8 的单词、词形转换、短语、句子，并独立加入不规则动词专项。可继续按相同 JSON 结构扩充。

AI 生成及资料识别可能有误，请以教材和老师要求为准。
