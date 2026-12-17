# 产品图片与名称错位盘点报告

生成时间：2026-12-17
数据来源：Supabase `products` 表（114 条）+ 视觉逐一核对 113 张主图

## 结论摘要

- 数据层面正常：113 个产品各有唯一图片 URL，无重复引用、无空引用（仅 `Acrylic Guide Sign` 无图）。
- 但**部分图片文件内容与产品名称对不上**，属于当初批量导入时"图片内容错位"，不是代码 bug。
- 明确错位 **14 个**（必改），存疑 **2 个**（建议人工再确认）。

## 错位规律

错位产品的图片文件名时间戳集中在 `1783xxxxxxx`（约 2026-06 批量上传），
且图片内容之间存在"互换"：某产品的图实际是另一个产品的图。
典型：`Custom Acrylic Tray`(托盘) 的图是"Hello 霓虹灯牌"，`Menu Holder`(菜单架) 的图是"纸巾盒"。

## 明确错位清单（14 个，需重新配图）

| 产品名 | slug | 图片文件名 | 图片实际内容 |
|---|---|---|---|
| Custom Acrylic Donation Box | donation-box | 1783910128702-1.jpeg | 橙色多层置物架 |
| Acrylic Brochure Holder | brochure-holder | 1783908445945-1.jpeg | 电子产品展示台 |
| Custom Acrylic Heat-Bending Stand | acrylic-heat-bending-stand | 1785203595313-1.webp | 木质底座证书/标牌架 |
| Custom Acrylic POP Display | pop-display | 1783498668558-1.png | 手持小透明零件 |
| Acrylic ornament display rack | acrylic-ornament-display-rack | 1796003585535-----.png | 空橙色方盒 |
| Acrylic Display Shelf Panel | display-shelf-2 | 1784618331174-...webp | 带透明罩的工业设备 |
| Acrylic Wall Shelf | wall-shelf | 1784617791637-...jpeg | 墙上设备防护锁盒 |
| Custom Acrylic Tray | custom-acrylic-tray | 1783490138298-1.webp | Hello 霓虹灯牌 |
| Custom Acrylic Machine Guard | machine-guard | 1783495808786-1.jpg | 防护面罩 face shield |
| Custom Acrylic Directional Sign | directional-sign | 1783912236202-11.jpg | 彩色收纳盒 |
| Custom Acrylic Menu Holder | menu-holder | 1783911949723-9.jpg | 纸巾盒 |
| Custom Acrylic Table Sign | table-sign | 1783912071933-6.jpg | 笔筒 |
| Custom Acrylic Wall Sign | wall-sign | 1783911690518-3.jpg | 抽屉收纳/麻将盒 |
| Custom Acrylic OEM Products | oem-acrylic-product | 1783489954186-4.jpeg | 办公室玻璃隔断场景 |

## 存疑清单（2 个，建议人工确认）

| 产品名 | slug | 图片文件名 | 图片实际内容 |
|---|---|---|---|
| Custom Acrylic Safety Screen | safety-screen | 1783493343319-1.jpg | 透明球罩 |
| Protective Cover | protective-cover | 1783492965169-1.png | 弧形罩 |

## 处理建议

1. **有正确图片**：在后台逐个打开这些产品，编辑时删除错误主图、上传正确图。
2. **图片本身没问题只是配错位置**：这批 `1783xxxxxxx` 图片内容其实是"另一批产品的图"，可对照全站产品名反查——例如"Hello 灯牌"的图应该配给灯箱类产品，"纸巾盒"应配给收纳盒类。
3. **无正确图**：先把错误图清空（占位图），避免前台继续展示错图误导客户。

## 附：未错位部分

其余约 97 个产品（accessories、大部分 boxes/displays/signage、furniture、trophies 等分类）
经视觉核对图片与名称基本相符，无需处理。
