# 中国铁路关系列表

静态网页展示 OpenStreetMap 中中国大陆境内的 `route=railway` 关系。点击线路编号或关系 ID 可打开对应的 OSM 页面。

[车次列表](./trains.html)展示 OSM 关系 21784096 的直接成员关系。

线路和车次列表在简明表格模式下仅搜索各列的字段值，疑点提示可通过「OSM 疑点」筛选查看。切换到全部标签模式后，可以搜索关系 ID、名称、编号和任意标签。

## 本地预览

在此目录运行 `python -m http.server 8000`，打开 [本地预览](http://localhost:8000/)。

## GitHub Pages

将此目录中的文件提交到 GitHub 仓库。在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，再选择包含这些文件的分支和 **/ (root)** 目录。网页通过相对路径读取随站点一起发布的 `relations.json`。

## 数据来源

`relations.json` 通过 Overpass API 的 `maps.mail.ru` 实例获取，查询如下。

```overpass
[out:json][timeout:120];
area["admin_level"="4"]
    ["ISO3166-2"~"^CN-(AH|BJ|CQ|FJ|GD|GS|GX|GZ|HA|HB|HE|HI|HL|HN|JL|JS|JX|LN|NM|NX|QH|SC|SD|SH|SN|SX|TJ|XJ|XZ|YN|ZJ)$"]->.mainland;
relation["route"="railway"](area.mainland);
out tags;
```

查询范围为大陆 31 个省级行政区，跨境线路有成员落在该区域内时也会收录。旧版 `network=中国铁路` 快照保存在本地的 Git 忽略目录 `.archive/`。

`out tags` 返回关系 ID 和全部标签。网站在每次访问时读取随站点发布的同一份快照，数据时间取自响应的 `osm3s.timestamp_osm_base`。

数据由 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 提供，采用 ODbL 授权。

车次页面读取随站点发布的 `train-relations.json`。更新车次快照时，使用同一 Overpass 实例运行以下查询并将结果保存到该文件。查询只输出直接成员关系的 ID 和标签。

```overpass
[out:json][timeout:60];
relation(21784096);
relation(r);
out tags;
```
