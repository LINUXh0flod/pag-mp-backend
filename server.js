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

            await pool.query(
                `INSERT INTO respostas
                (apelido, cor, numero, comida, personagem)
                VALUES ($1, $2, $3, $4, $5)`,
                [
                    apelido.trim().slice(0, 30),
                    cor.trim().slice(0, 20),
                    numero.trim().slice(0, 10),
                    comida.trim().slice(0, 30),
                    personagem.trim().slice(0, 30)
                ]
            );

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

    // Consulta administrativa protegida por token.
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