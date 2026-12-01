---
title: "My first article"
description: "A short summary for the blog index."
layout: post
---

Replace this example with your writing. This is a draft and is excluded from the public build.

## A section

Write in **Markdown**, with [links](https://jekyllrb.com/) and lists.

```python
def expected_value(values, probabilities):
    return sum(v * p for v, p in zip(values, probabilities))
```

To add an image, put the file in `assets/img/` and use:

{% raw %}
```markdown
![Describe the image]({{ '/assets/img/your-image.jpg' | relative_url }})
```
{% endraw %}
