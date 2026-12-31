+++
title = '{{ replace .File.ContentBaseName "-" " " | title }}'
date = {{ .Date }}
lastmod = {{ .Date }}
description = "One-line summary: thesis + why it matters."
slug = '{{ path.Base .File.Dir }}'
tags = []
categories = []
# Optional banner: set a filename, or leave empty for no article banner.
image = ""
layout = "blog-post"
toc = true
draft = true
type = "story"
status = "draft"
publish_section = "stories"
thesis = ""
impact = ""
evidence = []
from_artifacts = []
+++
