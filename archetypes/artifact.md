+++
title = '{{ replace .File.ContentBaseName "-" " " | title }}'
date = {{ .Date }}
lastmod = {{ .Date }}
description = "Working note, experiment log, or reference artifact."
slug = '{{ path.Base .File.Dir }}'
tags = []
categories = []
# Optional banner: set a filename, or leave empty for no article banner.
image = ""
layout = "blog-post"
toc = true
draft = true
type = "artifact"
status = "draft"
publish_section = "artifacts"
thesis = ""
impact = ""
evidence = []
from_artifacts = []
+++
