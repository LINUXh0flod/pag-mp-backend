const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL
        ? { rejectUnauthorized: false }
        : false
});

async function iniciarServidor() {
    // Criar tabela no PostgreSQL
    await pool.query(`
        CREATE TABLE IF NOT EXISTS respostas (
            id SERIAL PRIMARY KEY,
            apelido VARCHAR(30) NOT NULL,
            cor VARCHAR(20) NOT NULL,
            numero VARCHAR(10) NOT NULL,
            comida VARCHAR(30) NOT NULL,
            personagem VARCHAR(30) NOT NULL,
            criada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Receber respostas do formulário
    app.post("/api/respostas", async (req, res) => {
        try {
            const { apelido, cor, numero, comida, personagem } = req.body;

            const campos = [apelido, cor, numero, comida, personagem];

            if (!campos.every(valor =>
                typeof valor === "string" && valor.trim().length > 0
            )) {
                return res.status(400).json({
                    success: false,
                    message: "Preencha todas as perguntas."
                });
            }

            const dados = {
                apelido: apelido.trim().slice(0, 30),
                cor: cor.trim().slice(0, 20),
                numero: numero.trim().slice(0, 10),
                comida: comida.trim().slice(0, 30),
                personagem: personagem.trim().slice(0, 30)
            };

            // Salvar no PostgreSQL
            const resultado = await pool.query(
                `INSERT INTO respostas
                (apelido, cor, numero, comida, personagem)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING id, criada_em`,
                [
                    dados.apelido,
                    dados.cor,
                    dados.numero,
                    dados.comida,
                    dados.personagem
                ]
            );

            // Mostrar respostas fictícias nos Logs da Render
            console.log("Nova resposta fictícia recebida:", {
                id: resultado.rows[0].id,
                ...dados,
                criada_em: resultado.rows[0].criada_em
            });

            res.json({
                success: true,
                message: "Respostas registradas!"
            });

        } catch (erro) {
            console.error("Erro ao salvar resposta:", erro.message);

            res.status(500).json({
                success: false,
                message: "Não foi possível salvar as respostas."
            });
        }
    });

    // Consulta administrativa protegida
    app.get("/api/admin/respostas", async (req, res) => {
        const token = process.env.ADMIN_TOKEN;

        if (!token || req.get("Authorization") !== `Bearer ${token}`) {
            return res.status(401).json({
                success: false,
                message: "Acesso não autorizado."
            });
        }

        try {
            const resultado = await pool.query(
                `SELECT id, apelido, cor, numero, comida, personagem, criada_em
                 FROM respostas
                 ORDER BY criada_em DESC`
            );

            res.json(resultado.rows);

        } catch (erro) {
            console.error("Erro ao consultar respostas:", erro.message);

            res.status(500).json({
                success: false,
                message: "Erro ao consultar respostas."
            });
        }
    });

    // Página inicial do servidor
    app.get("/", (req, res) => {
        res.send("Servidor do desafio está funcionando!");
    });

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`Servidor rodando na porta ${PORT}`);
    });
}

iniciarServidor().catch(erro => {
    console.error("Erro ao iniciar o servidor:", erro.message);
    process.exit(1);
});