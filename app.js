const expressionEl = document.getElementById("expression");
const outputEl = document.getElementById("output");
const keypadEl = document.querySelector(".keypad");
const operatorButtons = document.querySelectorAll(".btn-operator[data-value]");

const OPERATOR_SYMBOLS = {
  "/": "÷",
  "*": "×",
  "-": "−",
  "+": "+",
};

const state = {
  currentValue: "0",
  previousValue: null,
  operator: null,
  waitingForOperand: false,
  justEvaluated: false,
  isError: false,
};

function formatNumber(numStr) {
  if (numStr === "Error") return "Error";
  if (numStr === "-0") return "0";

  const [integerPart, decimalPart] = numStr.split(".");
  const parsedInt = Number(integerPart);

  if (!Number.isFinite(parsedInt)) {
    return "Error";
  }

  const formattedInt = parsedInt.toLocaleString("en-US");
  if (decimalPart !== undefined) {
    return `${formattedInt}.${decimalPart}`;
  }
  return formattedInt;
}

function cleanResult(value) {
  if (!Number.isFinite(value)) {
    return "Error";
  }
  const rounded = Number(value.toPrecision(12));
  if (!Number.isFinite(rounded)) {
    return "Error";
  }
  return String(rounded);
}

function calculate(aStr, bStr, op) {
  const a = parseFloat(aStr);
  const b = parseFloat(bStr);

  if (Number.isNaN(a) || Number.isNaN(b)) {
    return "Error";
  }

  switch (op) {
    case "+":
      return cleanResult(a + b);
    case "-":
      return cleanResult(a - b);
    case "*":
      return cleanResult(a * b);
    case "/":
      if (b === 0) return "Error";
      return cleanResult(a / b);
    default:
      return cleanResult(b);
  }
}

function updateActiveOperatorUI() {
  operatorButtons.forEach((btn) => {
    const isSelected =
      !state.isError &&
      state.waitingForOperand &&
      state.operator === btn.dataset.value;
    btn.classList.toggle("is-active", isSelected);
  });
}

function render() {
  outputEl.textContent = formatNumber(state.currentValue);
  outputEl.classList.toggle("is-error", state.isError);

  if (state.isError) {
    expressionEl.textContent = "Cannot divide by zero";
  } else if (state.previousValue !== null && state.operator) {
    const symbol = OPERATOR_SYMBOLS[state.operator] || state.operator;
    expressionEl.textContent = `${formatNumber(state.previousValue)} ${symbol}`;
  } else {
    expressionEl.textContent = "";
  }

  updateActiveOperatorUI();
}

function clearAll() {
  state.currentValue = "0";
  state.previousValue = null;
  state.operator = null;
  state.waitingForOperand = false;
  state.justEvaluated = false;
  state.isError = false;
  render();
}

function inputDigit(digit) {
  if (state.isError) {
    clearAll();
  }

  if (state.waitingForOperand) {
    state.currentValue = digit;
    state.waitingForOperand = false;
    state.justEvaluated = false;
  } else if (state.justEvaluated) {
    state.currentValue = digit;
    state.justEvaluated = false;
  } else {
    if (state.currentValue.replace("-", "").replace(".", "").length >= 12) {
      return;
    }
    state.currentValue =
      state.currentValue === "0" ? digit : state.currentValue + digit;
  }

  render();
}

function inputDecimal() {
  if (state.isError) {
    clearAll();
  }

  if (state.waitingForOperand || state.justEvaluated) {
    state.currentValue = "0.";
    state.waitingForOperand = false;
    state.justEvaluated = false;
  } else if (!state.currentValue.includes(".")) {
    state.currentValue += ".";
  }

  render();
}

function handleOperator(nextOperator) {
  if (state.isError) return;

  if (
    state.operator &&
    !state.waitingForOperand &&
    state.previousValue !== null
  ) {
    const result = calculate(
      state.previousValue,
      state.currentValue,
      state.operator,
    );
    if (result === "Error") {
      state.currentValue = "Error";
      state.previousValue = null;
      state.operator = null;
      state.waitingForOperand = false;
      state.isError = true;
      render();
      return;
    }
    state.previousValue = result;
    state.currentValue = result;
  } else if (state.previousValue === null) {
    state.previousValue = state.currentValue;
  }

  state.operator = nextOperator;
  state.waitingForOperand = true;
  state.justEvaluated = false;
  render();
}

function handleEquals() {
  if (
    state.isError ||
    state.operator === null ||
    state.previousValue === null
  ) {
    return;
  }

  const operandB = state.waitingForOperand
    ? state.previousValue
    : state.currentValue;
  const symbol = OPERATOR_SYMBOLS[state.operator] || state.operator;
  const fullExpr = `${formatNumber(state.previousValue)} ${symbol} ${formatNumber(operandB)} =`;

  const result = calculate(state.previousValue, operandB, state.operator);

  if (result === "Error") {
    state.currentValue = "Error";
    state.previousValue = null;
    state.operator = null;
    state.waitingForOperand = false;
    state.justEvaluated = false;
    state.isError = true;
    render();
    expressionEl.textContent = fullExpr;
    return;
  }

  state.currentValue = result;
  state.previousValue = null;
  state.operator = null;
  state.waitingForOperand = false;
  state.justEvaluated = true;
  render();
  expressionEl.textContent = fullExpr;
}

function handlePercent() {
  if (state.isError) return;

  const currentNum = parseFloat(state.currentValue);
  if (Number.isNaN(currentNum)) return;

  if (state.previousValue !== null && state.operator) {
    const baseNum = parseFloat(state.previousValue);
    state.currentValue = cleanResult((baseNum * currentNum) / 100);
  } else {
    state.currentValue = cleanResult(currentNum / 100);
  }

  state.waitingForOperand = false;
  render();
}

function handleBackspace() {
  if (state.isError) {
    clearAll();
    return;
  }

  if (state.waitingForOperand || state.justEvaluated) {
    return;
  }

  if (state.currentValue.length > 1) {
    const trimmed = state.currentValue.slice(0, -1);
    state.currentValue = trimmed === "-" ? "0" : trimmed;
  } else {
    state.currentValue = "0";
  }

  render();
}

keypadEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, value } = button.dataset;

  switch (action) {
    case "number":
      inputDigit(value);
      break;
    case "decimal":
      inputDecimal();
      break;
    case "operator":
      handleOperator(value);
      break;
    case "equals":
      handleEquals();
      break;
    case "clear":
      clearAll();
      break;
    case "percent":
      handlePercent();
      break;
    case "backspace":
      handleBackspace();
      break;
    default:
      break;
  }
});

function animateKey(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.classList.add("is-pressed");
  setTimeout(() => btn.classList.remove("is-pressed"), 110);
}

window.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    event.preventDefault();
    animateKey(`.btn-number[data-value="${key}"]`);
    inputDigit(key);
  } else if (key === ".") {
    event.preventDefault();
    animateKey('.btn[data-action="decimal"]');
    inputDecimal();
  } else if (["+", "-", "*", "/"].includes(key)) {
    event.preventDefault();
    animateKey(`.btn-operator[data-value="${key}"]`);
    handleOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    animateKey('.btn[data-action="equals"]');
    handleEquals();
  } else if (key === "Backspace") {
    event.preventDefault();
    animateKey('.btn[data-action="backspace"]');
    handleBackspace();
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    event.preventDefault();
    animateKey('.btn[data-action="clear"]');
    clearAll();
  } else if (key === "%") {
    event.preventDefault();
    animateKey('.btn[data-action="percent"]');
    handlePercent();
  }
});

render();
