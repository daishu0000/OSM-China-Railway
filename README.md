# 中国铁路关系列表

静态网页展示 OpenStreetMap 中中国大陆境内的 `route=railway` 关系。点击线路编号或关系 ID 可打开对应的 OSM 页面。

[车次列表](./trains.html)展示 OSM 关系 21784096 的直接成员关系。

线路和车次列表在简明表格模式下仅搜索各列的字段值，疑点提示可通过「OSM 疑点」筛选查看。切换到全部标签模式后，可以搜索关系 ID、名称、编号和任意标签。

## 本地预览

在此目录运行 `python -m http.server 8000`，打开 [本地预览](http://localhost:8000/)。

## GitHub Pages

将此目录中的文件提交到 GitHub 仓库。在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，再选择包含这些文件的分支和 **/ (root)** 目录。网页通过相对路径读取随站点一起发布的 `relations.json`。

## 数据来源

`relations.json` 的原始数据通过 Overpass API 的 `maps.mail.ru` 实例获取，查询如下。

```overpass
[out:json][timeout:120];
area["admin_level"="4"]
    ["ISO3166-2"~"^CN-(AH|BJ|CQ|FJ|GD|GS|GX|GZ|HA|HB|HE|HI|HL|HN|JL|JS|JX|LN|NM|NX|QH|SC|SD|SH|SN|SX|TJ|XJ|XZ|YN|ZJ)$"]->.mainland;
relation["route"="railway"](area.mainland);
out tags;
```

查询范围为大陆 31 个省级行政区，跨境线路有成员落在该区域内时也会收录。旧版 `network=中国铁路` 快照保存在本地的 Git 忽略目录 `.archive/`。

`out tags` 返回关系 ID 和全部标签。网站在每次访问时读取随站点发布的同一份快照，数据时间取自响应的 `osm3s.timestamp_osm_base`。

更新快照时，先参照《公开地图内容表示规范》（自然资规〔2023〕2号）第二十条和第二十一条复核线路标签及相关公开资料，再发布筛查后的 JSON。对可能涉及军事用途、监管设施或危险化学品集中储运设施的线路，复核公开展示依据，存疑的记录整条移出发布快照。`.archive/` 仅供本地保存原始数据。 [公开地图内容表示规范](https://ghzyj.gz.gov.cn/zwgk/newzcfg/ywly/content/mpost_9466245.html)

数据由 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 提供，采用 ODbL 授权。

车次页面读取随站点发布的 `train-relations.json`。更新车次快照时，使用同一 Overpass 实例运行以下查询并将结果保存到该文件。查询只输出直接成员关系的 ID 和标签。

```overpass
[out:json][timeout:60];
relation(21784096);
relation(r);
out tags;
```

## 许可证

本项目的源代码和项目文档采用 [MIT 许可证](./LICENSE)。`relations.json` 和 `train-relations.json` 中的 OpenStreetMap 数据归属 OpenStreetMap 贡献者，并按 ODbL 授权。 [OpenStreetMap 版权与许可](https://www.openstreetmap.org/copyright)

## 免责声明

本站展示的线路和车次来源于 OpenStreetMap 数据快照，仅供参考。数据可能存在遗漏、错误或更新滞后。铁路运营、车次时刻、购票和出行安排请以铁路运营方公布的信息为准。

项目按现状提供，维护者不对数据的准确性、完整性或时效性作出保证。在适用法律允许的范围内，维护者不对因使用本站或依赖其所展示的信息而产生的损失承担责任。
