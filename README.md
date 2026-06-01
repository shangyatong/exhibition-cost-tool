# 展会资料自动生成器

这是一个本地运行的中文 `Word` 展会资料生成工具，按你提供的模板结构输出内部报名审批文档。

## 当前能力

- 自动联网补全以下章节：
  - `一、展会基本信息`
  - `二、主要展品范围`
  - `七、参展原因和必要性`
- 自动保留以下空白结构，方便后续人工补充：
  - `三、参展费用`
  - `四、参展人员`
  - `五、参展产品`
  - `六、参展收益`
- 输出格式：`.docx`
- 版式来源：复用项目内模板 [template-source.docx](/C:/Users/Sytma/Documents/New%20project/template-source.docx)

## 启动网页表单

```bash
python app.py
```

启动后访问 [http://127.0.0.1:5000](http://127.0.0.1:5000)。

## 直接命令行生成

```bash
python generate_docx.py --name "GEO Connect Asia" --official-url "https://www.geoconnectasia.com/" --country "新加坡" --city "新加坡"
```

如果不指定 `--output`，文档会自动写入 `generated/` 目录。

## 安装依赖

```bash
pip install -r requirements.txt
```

## 项目结构

- [app.py](/C:/Users/Sytma/Documents/New%20project/app.py)：Flask 启动入口
- [generate_docx.py](/C:/Users/Sytma/Documents/New%20project/generate_docx.py)：命令行生成入口
- [exhibition_tool/research.py](/C:/Users/Sytma/Documents/New%20project/exhibition_tool/research.py)：联网调查与信息提炼
- [exhibition_tool/docx_builder.py](/C:/Users/Sytma/Documents/New%20project/exhibition_tool/docx_builder.py)：基于模板生成 Word
- [templates/index.html](/C:/Users/Sytma/Documents/New%20project/templates/index.html)：网页表单
- [static/styles.css](/C:/Users/Sytma/Documents/New%20project/static/styles.css)：页面样式
- [tests](/C:/Users/Sytma/Documents/New%20project/tests)：单元测试

## 测试

```bash
python -m unittest discover -s tests -v
```

## 说明

- 联网抓取优先使用官网及官网关联页面。
- 若公开信息不足，文档会保守输出，不会自动编造预算、人员、收益等内容。
- 生成文档默认保存在 `generated/` 目录，网页模式下浏览器也会直接下载。
