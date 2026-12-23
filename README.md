<div align="center">

# Bousalaty

### University Major Guidance

A machine-learning-powered web application that helps students explore suggested university major groups based on their information.

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-20232A?style=flat-square&logo=express&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)

[Overview](#overview) · [Architecture](#architecture) · [Getting Started](#getting-started) · [Run on Windows](#run-the-project-on-windows) · [ML Service](#machine-learning-service) · [Troubleshooting](#troubleshooting)

</div>

---

## Overview

Bousalaty helps students explore suggested university major groups using student-provided information and pretrained machine-learning models. The project combines a React frontend, a Node.js/Express backend, a Python prediction service, and a MySQL database.

> [!IMPORTANT]
> The training data is synthetic, and recommendations are for guidance only. They do not represent official university admission decisions or guarantee that a major is suitable for a student.

## Architecture

The frontend communicates with the Express server, which forwards machine-learning requests to FastAPI. The complete application requires all three services and MySQL to be running.

```mermaid
flowchart LR
    A[React Frontend] <--> B[Node.js / Express]
    B <--> C[FastAPI / ML Service]
    B <--> D[(MySQL Database)]
```

| Component | Technology | Local address |
| :--- | :--- | :--- |
| Frontend | React | [`http://localhost:3000`](http://localhost:3000) |
| Application server and API | Node.js & Express | `http://localhost:3001` |
| Machine-learning service | FastAPI | `http://127.0.0.1:8000` |
| Database | MySQL | `127.0.0.1:3306` |

## Getting Started

### Prerequisites

| Requirement | Details |
| :--- | :--- |
| Node.js | Node.js and npm |
| Python | Python 3.12 and `pip` |
| MySQL | MySQL Server |
| ML model dependencies | scikit-learn 1.6.1 and XGBoost 3.4.0, used by the saved models |

> [!NOTE]
> The VS Code MySQL extension is a database client; it does not install MySQL Server.

### 1. Set up the database

Start MySQL Server, connect to it using MySQL Workbench or another SQL editor, and run:

```sql
CREATE DATABASE bousalaty CHARACTER SET utf8mb4;
```

Open `backend/config/config.json` and make sure the `development` settings (username, password, and host) match your local MySQL configuration.

### 2. Configure environment variables

Create a file named `.env` inside the `backend` directory and add:

```env
JWT_SECRET=replace_this_with_a_long_private_secret
```

Optionally, add a Groq API key to enable the chatbot:

```env
GROQ_API_KEY=your_personal_api_key
```

> [!WARNING]
> Do not share these values or commit the `.env` file to Git.

## Run the Project on Windows

Open **three separate PowerShell terminals** in the project root. Start each service in its own terminal and leave all three running.

### Terminal 1 — Machine-learning service

```powershell
cd .\ml_service
py -3.12 -m venv .venv312
.\.venv312\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

<details>
<summary>PowerShell blocks virtual-environment activation?</summary>

If PowerShell blocks virtual-environment activation, run the following command in the **same terminal**, then retry activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

</details>

### Terminal 2 — Backend and database

```powershell
cd .\backend
npm install
npx sequelize-cli db:migrate
node seed-ml-majors.js
node index.js
```

> [!NOTE]
> Running `node seed-ml-majors.js` to add the machine-learning catalog entries is optional. MySQL must be running and the `bousalaty` database must exist before running migrations.

### Terminal 3 — Frontend

```powershell
cd .\frontend
npm install
npm start
```

Once all services are running, open **[http://localhost:3000](http://localhost:3000)** in your browser.

## Machine-Learning Service

### Service endpoints

| Purpose | Endpoint |
| :--- | :--- |
| ML health check | [`/health`](http://127.0.0.1:8000/health) |
| Interactive FastAPI documentation | [`/docs`](http://127.0.0.1:8000/docs) |
| Health check through the application server | [`/ml/health`](http://localhost:3001/ml/health) |
| Single prediction | `/predict` |
| Batch predictions | `/batch` |

### Saved models

- Support Vector Machine (SVM)
- XGBoost
- Random Forest
- Decision Tree
- Naive Bayes

## Jupyter Notebooks

`ml_service/requirements.txt` includes the packages used by the service and notebooks. After activating the virtual environment from `ml_service`, run:

```powershell
python -m jupyter notebook
```

> [!NOTE]
> Some notebook cells import `google.colab` and use Google Drive. These are Google Colab-specific features. To run the notebooks locally, update the relevant cells to use local files.

## Troubleshooting

| Issue | Solution |
| :--- | :--- |
| `npm` or `node` is not recognized | Install Node.js, then close and reopen PowerShell or VS Code. |
| MySQL connection or migration failure | Make sure MySQL is running, the `bousalaty` database exists, and the connection settings in `backend/config/config.json` match your MySQL setup. |
| `ML service unavailable` or HTTP 502 | Make sure FastAPI is running on port `8000`. |
| `npm WARN deprecated` messages | These warnings indicate outdated packages and do not necessarily mean installation failed. Wait for installation to finish; continue if the prompt returns without an `npm ERR!` message. |

---

<div align="center">

**Bousalaty** · University Major Guidance

[Back to top](#bousalaty)

</div>
