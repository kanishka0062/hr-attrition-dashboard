# HR Attrition Analytics Dashboard

A professional, interactive HR analytics dashboard built with HTML, CSS, and JavaScript. This dashboard visualizes employee attrition factors using the IBM HR Analytics dataset.

## Features

-   **Live Data Processing**: Computes all statistics and charts directly from `hr.csv` using PapaParse and JavaScript.
-   **Interactive Filters**: Filter by Department and Job Role to update all KPIs and charts across all tabs.
-   **Three Focused Views**:
    -   **Overview**: Key performance indicators (KPIs) and departmental breakdown.
    -   **Drivers**: Analysis of attrition by Overtime, Tenure, and Job Satisfaction.
    -   **Role Risk**: Identification of high-risk job roles.
-   **Professional Design**: Clean, modern UI with a teal and neutral color palette, fully responsive for desktop and mobile.
-   **Tech Stack**: Plotly.js for visualizations, PapaParse for CSV handling, and Vanilla JS for interactivity.

## How to Run Locally

1.  **Prepare the Dataset**: Ensure the `hr.csv` file is in the same directory as `index.html`.
2.  **Open the File**: Since the app loads a local CSV file, some browsers may block the request due to CORS policies if opened directly as a file (e.g., `file://...`).
3.  **Use a Local Server**:
    -   If you have Python installed, run: `python3 -m http.server 8000`
    -   Open your browser and navigate to `http://localhost:8000`.
    -   Alternatively, use the "Live Server" extension in VS Code.

## How to Deploy to GitHub Pages

1.  **Create a Repository**: Create a new repository on GitHub.
2.  **Upload Files**: Upload `index.html`, `script.js`, and `hr.csv` to the main branch.
3.  **Enable Pages**:
    -   Go to **Settings** > **Pages**.
    -   Under **Build and deployment**, set the source to **Deploy from a branch**.
    -   Select the `main` branch and `/ (root)` folder, then click **Save**.
4.  **View Site**: Your dashboard will be live at `https://<your-username>.github.io/<repo-name>/` within a few minutes.

## Data Source

The dashboard uses the [IBM HR Analytics Employee Attrition & Performance](https://www.kaggle.com/datasets/pavansubhasht/ibm-hr-analytics-attrition-dataset) dataset.
