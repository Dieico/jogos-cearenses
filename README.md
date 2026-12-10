# Jogos do Ceará

Catálogo comunitário, aberto e gratuito para registrar jogos digitais desenvolvidos no Ceará — de grandes lançamentos a demos, projetos em desenvolvimento e jogos de game jam.

O site é 100% estático (HTML, CSS e JavaScript puro), sem dependências de build e pronto para hospedagem gratuita no **GitHub Pages**.

## Como rodar localmente

Como o site carrega `data/jogos.json` via `fetch`, abra-o usando um servidor HTTP local (evite abrir `index.html` diretamente via `file://`).

Escolha uma das opções abaixo na pasta do projeto:

- **Python 3**:
  ```bash
  python -m http.server 8000
  ```
- **Node.js (npx)**:
  ```bash
  npx serve .
  ```
- **VS Code**: use a extensão **Live Server** clicando com o botão direito em `index.html` → *Open with Live Server*.

Depois, acesse `http://localhost:8000` (ou a porta indicada no terminal).

## Como adicionar um novo jogo

1. Você pode usar o botão **"+ Cadastrar Jogo"** no próprio site para preencher o formulário e copiar o JSON já formatado.
2. Abra o arquivo `data/jogos.json`.
3. Adicione o novo objeto dentro do array `"jogos"` seguindo o padrão:

```json
{
  "id": "slug-unico",
  "titulo": "Nome do Jogo",
  "estudio": "Nome do Estúdio ou Dev",
  "cidade": "Fortaleza",
  "ano": 2026,
  "status": "Lançado",
  "generos": ["Ação", "Aventura"],
  "plataformas": ["PC"],
  "sinopse": "Descrição curta em português.",
  "capa": "",
  "cor_destaque": "#E05A47",
  "links": {
    "steam": "",
    "itch": "",
    "site": "",
    "instagram": ""
  }
}
```

- **Status aceitos**: `"Lançado"`, `"Em desenvolvimento"`, `"Demo"` ou `"Game Jam"`.
- **Capa opcional**: se deixar `"capa": ""`, o catálogo gera automaticamente uma capa estilizada usando `"cor_destaque"`.
- Atualize o campo `"atualizado_em"` no topo de `data/jogos.json` (formato `AAAA-MM-DD`).

## Como publicar de graça no GitHub Pages

1. Crie um repositório no GitHub (por exemplo, `jogos-do-ceara`) e envie os arquivos deste projeto para a branch `main`.
2. No repositório, acesse **Settings → Pages**.
3. Em **Build and deployment**, escolha:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` e pasta `/ (root)`
4. Clique em **Save**. Em cerca de 1 minuto o site estará no ar em `https://<seu-usuario>.github.io/jogos-do-ceara/`.
