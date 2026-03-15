# 🧵 Ateliê Cortinas – Sistema de Gestão

Sistema completo para gerenciar pedidos de cortinas, clientes e funcionárias.

---

## ✅ O que o sistema faz

**Para a dona do ateliê (Admin):**
- Dashboard com resumo de pedidos ativos, faturamento do mês e prazos próximos
- Cadastro e gerenciamento de **clientes**
- Cadastro de **funcionárias** (Costureira e Auxiliar de Costura) com valor por metro
- Cadastro de **tipos de cortina** com preço por m²
- Criação e gestão completa de **pedidos**
- Atribuição de pedidos às funcionárias com cálculo automático de salário
- Controle de **prazo de entrega** com alertas visuais
- Controle de **pagamento** (não pago / sinal pago / pago)
- **Relatório mensal** com faturamento, tipos vendidos e pagamento por funcionária

**Para os clientes:**
- Cadastro próprio e login
- Criar pedidos informando tipo, quantidade, altura e largura das cortinas
- Adicionar produtos extras (barras, acessórios) ou serviços adicionais
- Acompanhar o status do pedido em tempo real (Pendente → Produção → Pronto → Entregue)
- Ver o valor do pedido e situação do pagamento

---

## 📁 Estrutura do Projeto

```
cortinas-app/
├── backend/          ← Node.js + Express + SQLite
│   ├── server.js
│   ├── db/schema.js  ← Banco de dados e seed inicial
│   ├── routes/       ← auth, clients, employees, orders, reports
│   └── middleware/   ← Autenticação JWT
└── frontend/         ← React + Vite + Tailwind CSS
    └── src/
        ├── pages/admin/   ← Dashboard, Clientes, Funcionárias, Pedidos, Relatórios
        └── pages/client/  ← Meus Pedidos, Novo Pedido
```

---

## 🚀 Como instalar e rodar

### Pré-requisitos
- [Node.js](https://nodejs.org) versão 18 ou superior

### 1. Instalar as dependências do backend

```bash
cd cortinas-app/backend
npm install
```

### 2. Instalar as dependências do frontend

```bash
cd cortinas-app/frontend
npm install
```

### 3. Rodar em desenvolvimento (dois terminais)

**Terminal 1 – Backend:**
```bash
cd cortinas-app/backend
npm run dev
```

**Terminal 2 – Frontend:**
```bash
cd cortinas-app/frontend
npm run dev
```

Acesse: **http://localhost:5173**

---

## 🏭 Build para produção (opcional)

```bash
# 1. Fazer o build do frontend
cd cortinas-app/frontend
npm run build

# 2. Rodar só o backend (que também serve o frontend)
cd cortinas-app/backend
npm start
```

Acesse: **http://localhost:3001**

---

## 🔑 Credenciais iniciais

| Perfil | Email | Senha |
|--------|-------|-------|
| **Admin (dona do ateliê)** | admin@cortinas.com | admin123 |

> ⚠️ **Importante:** Troque a senha do admin após o primeiro acesso!

---

## 📋 Como usar o sistema

### Primeiro acesso (Admin)
1. Entre com `admin@cortinas.com` / `admin123`
2. Vá em **Tipos de Cortina** e ajuste os tipos e preços por m²
3. Vá em **Funcionárias** e cadastre as costureiras com o valor por metro
4. Compartilhe o link do sistema com seus clientes para eles criarem conta

### Fluxo de um pedido
1. Cliente cria conta e faz login
2. Cliente vai em "Novo Pedido" e informa:
   - Tipo de cortina, quantidade, altura e largura
   - Produtos/serviços extras (barras, instalação etc.)
   - Data desejada para entrega
3. Admin vê o pedido no Dashboard
4. Admin abre o pedido → atualiza status → atribui funcionária(s)
5. O sistema calcula automaticamente o salário de cada funcionária
6. Admin atualiza o pagamento conforme recebe
7. Cliente acompanha o status pelo app

### Cálculo de preço
> Preço = Quantidade × Altura (m) × Largura (m) × Preço por m² do tipo de cortina

### Cálculo de salário das funcionárias
> Salário = Metros trabalhados × Valor por metro da funcionária
> - Costureira e Auxiliar têm valores por metro independentes

---

## 🛠️ Tecnologias utilizadas

- **Backend:** Node.js, Express, SQLite (banco de dados local), JWT (autenticação), bcrypt (senhas)
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios

---

## 💡 Dicas

- O banco de dados fica salvo em `backend/db/cortinas.db` – faça backup desse arquivo!
- Para rodar em outro computador da rede, use o IP local em vez de `localhost`
- Para uso na internet, é necessário hospedar em um servidor (Railway, Render, VPS etc.)
