"""Question banks for each interview role. The agent picks a few per call."""

import random

ROLES: dict[str, dict] = {
    "fde": {
        "title": "Forward Deployed Engineer",
        "questions": [
            "Tell me about a time you had to ship something for a customer when the requirements kept changing. How did you decide what to build first?",
            "A customer says our AI assistant gives wrong answers about their own documents. Walk me through how you would debug that on a call with them.",
            "You have two weeks to get a proof of concept live inside a bank's network with no internet access. What questions do you ask on day one?",
            "How would you explain retrieval augmented generation to a non-technical operations manager, and why it helps their team?",
            "A customer's data is in an old SQL Server database, a SharePoint site and a pile of PDFs. How would you design the ingestion pipeline?",
            "Tell me about a technical disagreement you had with a customer or a manager. What happened and what did you learn?",
            "Our product works for ninety percent of a customer's use cases. They want custom code for the rest. How do you decide what goes back into the core product?",
            "How do you measure whether a deployment you did is actually successful for the customer, three months later?",
            "A demo breaks in front of the customer's leadership. What do you do in that moment, and what do you do after?",
            "Describe a piece of software you built end to end. What would you change if you rebuilt it today?",
        ],
    },
    "genai": {
        "title": "GenAI Engineer",
        "questions": [
            "Walk me through how you would build a chatbot that answers questions over ten thousand internal PDFs. Which parts would you build first?",
            "Your RAG system retrieves the right chunk but the model still answers wrongly. What could be going on, and how do you check?",
            "How do you choose chunk size and overlap for a retrieval pipeline? What trade-offs have you seen?",
            "How would you evaluate an LLM feature before shipping it? What would your test set and metrics look like?",
            "Explain the difference between fine-tuning, prompt engineering and retrieval. When would you pick each one?",
            "How would you reduce the cost and latency of an LLM feature that is getting too expensive in production?",
            "What is prompt injection, and how would you defend an agent that can call tools and read emails?",
            "Explain how function calling or tool use works in modern LLM APIs, and a bug you might hit with it.",
            "How do embeddings work, and how would you pick an embedding model for Hindi and English mixed text?",
            "Tell me about an LLM project you built. What broke, and how did you fix it?",
        ],
    },
    "ml": {
        "title": "ML Engineer",
        "questions": [
            "Explain the bias variance trade-off with an example from a model you trained.",
            "Your classification model has ninety eight percent accuracy, but the business says it is useless. What might be wrong?",
            "How do you handle a heavily imbalanced dataset, for example fraud detection with one percent positives?",
            "Walk me through how gradient descent trains a neural network. What is the role of the learning rate?",
            "What is data leakage? Give an example of how it can sneak into a project.",
            "How would you choose between a gradient boosted tree model and a neural network for tabular data?",
            "Explain precision, recall and F1. When would you optimise for recall over precision?",
            "What is overfitting, and what are three ways you would reduce it?",
            "How would you design features for a model that predicts whether a delivery will be late?",
            "Tell me about a model you built from data to result. What decision are you most proud of?",
        ],
    },
    "mlops": {
        "title": "MLOps Engineer",
        "questions": [
            "How would you take a model from a data scientist's notebook to a production API? Walk me through the steps.",
            "What is model drift, and how would you detect it in production?",
            "How would you set up CI and CD for a machine learning project? What is different from normal software?",
            "A model's predictions in production differ from what you saw offline. How do you debug that?",
            "How do you version data, code and models together so that a result can be reproduced months later?",
            "Explain how you would serve a large model on GPUs with low latency. What would you tune?",
            "What would you monitor for a model in production, beyond CPU and memory?",
            "How would you roll out a new model version safely? Explain canary or shadow deployments.",
            "Docker and Kubernetes: why do ML teams use them, and what problems have you hit with them?",
            "Tell me about a pipeline or deployment you built. What failed and how did you make it more reliable?",
        ],
    },
}

DEFAULT_ROLE = "genai"


def pick_questions(role: str, n: int = 5, seed: int | None = None) -> list[str]:
    """Pick n questions, always ending with the bank's last (open, project-story) question."""
    bank = ROLES[role]["questions"]
    rng = random.Random(seed)
    return [*rng.sample(bank[:-1], n - 1), bank[-1]]
