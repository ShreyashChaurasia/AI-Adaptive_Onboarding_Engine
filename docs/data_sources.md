# Data Sources

This document describes the datasets used by the AI-Adaptive Onboarding Engine.

## 1. O*NET Occupational Data
- **Source**: [National Center for O*NET Development](https://www.onetcenter.org/)
- **Release**: 30.1 (December 2025)
- **Tables Used**:
  - `Skills.txt`: Used for core occupational skills and importance scores.
  - `Knowledge.txt`: Used for specialized knowledge domains.
  - `Technology Skills.txt`: Used for software and technology requirements.
- **Processing**: We merge these tables and filter them for technical, operational, and desk/admin roles. We assign a domain and category to each entry to facilitate accurate skill normalization.

## 2. Resume Dataset
- **Source**: [Kaggle - Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset/data)
- **Usage**: Used to provide realistic sample resumes for end-to-end testing and to calibrate the parser's extraction accuracy.

## 3. Jobs and Job Descriptions
- **Source**: [Kaggle - Jobs and Job Description](https://www.kaggle.com/datasets/kshitizregmi/jobs-and-job-description)
- **Usage**: Used to provide realistic job descriptions (JDs) for gap analysis and learning path generation testing.

## 4. Internal Course Catalog
- **Location**: `data/catalog.json`
- **Description**: A curated collection of 50+ learning modules across technical, operational, and desk/admin domains. Each module includes metadata like duration, difficulty level, and prerequisite skills.
