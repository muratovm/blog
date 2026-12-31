+++
title = '{{ replace .File.ContentBaseName "-" " " | title }}'
date = {{ .Date }}
lastmod = {{ .Date }}
description = "Add a one-sentence summary for SEO and previews."
slug = '{{ path.Base .File.Dir }}'
tags = []
categories = []
series = []
# Optional banner: set a filename, or leave empty for no article banner.
image = ""
layout = "blog-post"
toc = true
draft = true
+++
