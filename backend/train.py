
import pandas as pd
from ml_model import MLModel
import os

if __name__ == "__main__":
    print("Initializing model training...")
    try:
        model = MLModel()
        
        data_path = 'data/Bengaluru_House_Data_random_filled.csv'
        if not os.path.exists(data_path):
             print(f"Error: Dataset not found at {data_path}")
             exit(1)
             
        df = pd.read_csv(data_path)
        print(f"Loaded dataset with {len(df)} rows.")
        
        # Train
        print("Training models... (this may take a minute)")
        results = model.train_multiple_models(df)
        
        print("\nTraining complete!")
        print(f"Best Model Selected: {results.get('best_model')}")
        print("Metrics:", results.get('metrics'))
        
    except Exception as e:
        print(f"Error: {e}")
