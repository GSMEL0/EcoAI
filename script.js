// ECOCICLO IA - versão pronta para Teachable Machine
// 1) No Teachable Machine, exporte como TensorFlow.js > Upload my model
// 2) Cole o link abaixo, mantendo a barra final /
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/xeq6Nnnfj/";

let model, webcam, maxPredictions;
let score = Number(localStorage.getItem("ecoScore")) || 0;
let currentCamera = "environment"; // environment = traseira | user = frontal
let lastMaterial = "";
let lastTime = 0;

const materialData = {
  papel: {
    nome: "Papel",
    lixeira: "Lixeira azul",
    classe: "blue",
    pontos: 10,
    dica: "Pode ser reciclado se estiver limpo e seco. Evite papel engordurado."
  },
  plastico: {
    nome: "Plástico",
    lixeira: "Lixeira vermelha",
    classe: "red",
    pontos: 10,
    dica: "Lave embalagens quando possível. Garrafas PET e potes limpos têm maior chance de reciclagem."
  },
  metal: {
    nome: "Metal",
    lixeira: "Lixeira amarela",
    classe: "yellow",
    pontos: 12,
    dica: "Latas de alumínio e aço são muito recicláveis. Cuidado com objetos cortantes."
  },
  vidro: {
    nome: "Vidro",
    lixeira: "Lixeira verde",
    classe: "green",
    pontos: 12,
    dica: "Vidro deve ser separado com cuidado. Se estiver quebrado, embale para evitar acidentes."
  },
  organico: {
    nome: "Orgânico",
    lixeira: "Compostagem / lixo orgânico",
    classe: "brown",
    pontos: 8,
    dica: "Restos de alimentos podem virar adubo por compostagem."
  },
  eletronico: {
    nome: "Eletrônico",
    lixeira: "Descarte especial",
    classe: "orange",
    pontos: 15,
    dica: "Eletrônicos precisam de ponto de coleta específico por causa de metais e componentes químicos."
  },
  outros: {
    nome: "Outros / não identificado",
    lixeira: "Não descartar como reciclável comum",
    classe: "gray",
    pontos: 0,
    dica: "Esse objeto não faz parte das classes recicláveis treinadas ou precisa de análise manual."
  }
};

document.getElementById("score").textContent = score;
document.getElementById("startBtn").addEventListener("click", startSystem);
document.getElementById("switchBtn").addEventListener("click", switchCamera);
document.getElementById("resetBtn").addEventListener("click", resetScore);

async function startSystem() {
  if (MODEL_URL.includes("COLE_AQUI")) {
    alert("Cole primeiro o link do modelo do Teachable Machine no arquivo script.js");
    return;
  }

  document.getElementById("startBtn").disabled = true;
  document.getElementById("switchBtn").disabled = false;

  await loadModel();
  await setupCamera();
  window.requestAnimationFrame(loop);
}

async function loadModel() {
  const modelURL = MODEL_URL + "model.json";
  const metadataURL = MODEL_URL + "metadata.json";
  model = await tmImage.load(modelURL, metadataURL);
  maxPredictions = model.getTotalClasses();
}

async function setupCamera() {
  const container = document.getElementById("webcam-container");
  container.innerHTML = "";

  webcam = new tmImage.Webcam(430, 430, false);

  try {
    await webcam.setup({ facingMode: currentCamera });
  } catch (error) {
    alert("Não consegui abrir a câmera escolhida. Vou tentar a câmera padrão.");
    await webcam.setup();
  }

  await webcam.play();
  container.appendChild(webcam.canvas);
}

async function switchCamera() {
  currentCamera = currentCamera === "environment" ? "user" : "environment";

  if (webcam) {
    webcam.stop();
  }

  await setupCamera();
}

async function loop() {
  if (webcam) {
    webcam.update();
    await predict();
  }
  window.requestAnimationFrame(loop);
}

async function predict() {
  const predictions = await model.predict(webcam.canvas);
  predictions.sort((a, b) => b.probability - a.probability);

  const best = predictions[0];
  const className = normalizeClass(best.className);
  const confidence = Math.round(best.probability * 100);

  // Se a confiança for baixa, tratamos como "outros" para evitar erro com fundo/parede.
  if (confidence < 75) {
    updateResult("outros", confidence);
    return;
  }

  updateResult(className, confidence);
}

function normalizeClass(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ç/g, "c")
    .trim();
}

function updateResult(material, confidence) {
  const data = materialData[material] || materialData.outros;

  document.getElementById("materialName").textContent = data.nome;
  document.getElementById("confidence").textContent = `Confiança: ${confidence}%`;
  document.getElementById("tip").textContent = data.dica;

  const bin = document.getElementById("bin");
  bin.className = `bin ${data.classe}`;
  bin.textContent = data.lixeira;

  addPoints(material, data);
}

function addPoints(material, data) {
  const now = Date.now();

  // Evita somar pontos sem parar quando o mesmo objeto fica na câmera.
  if (material === lastMaterial && now - lastTime < 5000) return;

  lastMaterial = material;
  lastTime = now;

  if (data.pontos > 0) {
    score += data.pontos;
    localStorage.setItem("ecoScore", score);
    document.getElementById("score").textContent = score;
  }

  addHistory(data.nome, data.lixeira, data.pontos);
}

function addHistory(nome, lixeira, pontos) {
  const list = document.getElementById("history");
  const item = document.createElement("li");
  const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  item.textContent = `${time} - ${nome} → ${lixeira} ${pontos > 0 ? `(+${pontos} pontos)` : ""}`;
  list.prepend(item);

  while (list.children.length > 8) {
    list.removeChild(list.lastChild);
  }
}

function resetScore() {
  score = 0;
  localStorage.setItem("ecoScore", score);
  document.getElementById("score").textContent = score;
  document.getElementById("history").innerHTML = "";
}
