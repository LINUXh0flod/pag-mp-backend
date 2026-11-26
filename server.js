const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

let respostas = [];

app.post("/api/respostas", (req, res) => {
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

    respostas.push({
        apelido: apelido.trim().slice(0, 30),
        cor: cor.trim().slice(0, 20),
        numero: numero.trim().slice(0, 10),
        comida: comida.trim().slice(0, 30),
        personagem: personagem.trim().slice(0, 30)
    });

    res.json({
        success: true,
        message: "Respostas registradas!"
    });
});

app.get("/", (req, res) => {
    res.send("Servidor do desafio está funcionando!");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});