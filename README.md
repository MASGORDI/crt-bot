name: Claude Code
on:
  workflow_dispatch:

jobs:
  claude:
    runs-on: ubuntu-latest
    permissions:
      contents: write   # necesario para que pueda hacer commit/push
    steps:
      - uses: actions/checkout@v4
      - name: Install Claude Code
        uses: pleaseai/setup-claude-code@v1.1.4
      # ...aquí irían los pasos para invocar a Claude con tu ANTHROPIC_API_KEY (como secret del repo)
