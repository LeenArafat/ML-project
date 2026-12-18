# Bousalaty | University Major Guidance

A web application that helps students explore suggested university major groups using student-provided information and pretrained machine-learning models. The project consists of a React frontend, a Node.js/Express backend, a Python prediction service, and a MySQL database.

> **Disclaimer:** The training data is synthetic, and recommendations are for guidance only. They do not represent official university admission decisions or guarantee that a major is suitable for a student.

## Project components

| Component | Technology | Local address |
|---|---|---|
| Frontend | React | `http://localhost:3000` |
| Application server and API | Node.js and Express | `http://localhost:3001` |
| Machine-learning service | FastAPI | `http://127.0.0.1:8000` |
| Database | MySQL | `127.0.0.1:3306` |

The frontend communicates with the Express server, which forwards machine-learning requests to FastAPI. Run all three services and MySQL to use the complete application.

## Prerequisites

- Node.js and npm.
- Python and `pip`.
- MySQL Server. The VS Code MySQL extension is a database client; it does not install the server.

## Initial setup

### 1. Set up the database

Start MySQL Server, connect to it using MySQL Workbench or another SQL editor, and run:

```sql
CREATE DATABASE bousalaty CHARACTER SET utf8mb4;
```

Open `backend/config/config.json` and make sure the `development` settings (username, password, and host) match your local MySQL configuration.

### 2. Configure backend environment variables

Create a file named `.env` inside the `backend` directory and add:

```env
JWT_SECRET=replace_this_with_a_long_private_secret
```

Optionally, add a Groq API key to enable the chatbot:

```env
GROQ_API_KEY=your_personal_api_key
```

Do not share these values or commit the `.env` file to Git.

## Run the project on Windows

Open three separate PowerShell terminals in the project root. Start each service in its own terminal and leave all three running.

### Terminal 1: Machine-learning service

```powershell
cd .\ml_service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

If PowerShell blocks virtual-environment activation, run the following command in the **same terminal**, then retry activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### Terminal 2: Backend and database

```powershell
cd .\backend
npm install
npx sequelize-cli db:migrate
node seed-ml-majors.js
node index.js
```

Running `node seed-ml-majors.js` to add the machine-learning catalog entries is optional. MySQL must be running and the `bousalaty` database must exist before running migrations.

### Terminal 3: Frontend

```powershell
cd .\frontend
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Check the ML service

- Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)
- Interactive FastAPI documentation: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Health check through the application server: [http://localhost:3001/ml/health](http://localhost:3001/ml/health)

The ML service supports single predictions through `/predict` and batch predictions through `/batch`. The saved models include SVM, XGBoost, Random Forest, Decision Tree, and Naive Bayes.

## Run the Jupyter notebooks

`ml_service/requirements.txt` includes the packages used by the service and notebooks. After activating the virtual environment from `ml_service`, run:

```powershell
python -m jupyter notebook
```

Some notebook cells import `google.colab` and use Google Drive, which are Google Colab-specific features. To run those notebooks locally, update the relevant cells to use local files.

## Troubleshooting

- **`npm` or `node` is not recognized:** Install Node.js, then close and reopen PowerShell or VS Code.
- **MySQL connection or migration failure:** Make sure MySQL is running, the `bousalaty` database exists, and the connection settings in `backend/config/config.json` match your MySQL setup.
- **`ML service unavailable` or HTTP 502:** Make sure FastAPI is running on port `8000`.
- **`npm WARN deprecated` messages:** These warnings indicate outdated packages and do not necessarily mean installation failed. Wait for installation to finish; continue if the prompt returns without an `npm ERR!` message.
