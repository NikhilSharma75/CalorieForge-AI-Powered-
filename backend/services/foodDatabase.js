const ifct2017 = require('ifct2017');

class FoodDatabase {
  constructor() {
    this.initialized = false;
    this.foods = [];
    this.foodMap = new Map();
  }

  async initialize() {
    if (this.initialized) return;
    
    try {
      // Load the IFCT 2017 database
      const compositions = await ifct2017.compositions.load();
      
      // Convert to array if it's an object
      if (compositions && typeof compositions === 'object') {
        if (compositions instanceof Map) {
          this.foods = Array.from(compositions.values());
        } else {
          this.foods = Object.values(compositions);
        }
      }
      
      // Create a searchable map
      for (const food of this.foods) {
        const searchTerms = [
          food.name?.toLowerCase(),
          food.lang?.toLowerCase(),
          food.scie?.toLowerCase()
        ].filter(Boolean);
        
        for (const term of searchTerms) {
          if (!this.foodMap.has(term)) {
            this.foodMap.set(term, food);
          }
        }
      }
      
      this.initialized = true;
      console.log(`✅ IFCT 2017 Database loaded: ${this.foods.length} Indian foods`);
      
    } catch (error) {
      console.error('Failed to load IFCT 2017:', error);
      throw new Error('Food database unavailable');
    }
  }

  searchFood(query) {
    if (!this.initialized || !this.foods.length) return null;
    
    const searchTerm = query.toLowerCase().trim();
    
    // Direct match in map
    if (this.foodMap.has(searchTerm)) {
      const food = this.foodMap.get(searchTerm);
      return this.formatFood(food);
    }
    
    // Partial match search
    for (const food of this.foods) {
      if (food.name?.toLowerCase().includes(searchTerm)) {
        return this.formatFood(food);
      }
      if (food.lang?.toLowerCase().includes(searchTerm)) {
        return this.formatFood(food);
      }
    }
    
    return null;
  }

  formatFood(food) {
    return {
      name: food.name,
      hindiName: food.lang || null,
      scientificName: food.scie || null,
      foodGroup: food.grup || null,
      nutrition: {
        calories: Math.round((food.enerc || 0) * 4.184), // Convert kJ to calories
        protein: Math.round((food.protein || 0) * 10) / 10,
        carbs: Math.round((food.carbohydrate || 0) * 10) / 10,
        fat: Math.round((food.fat || 0) * 10) / 10,
        fiber: Math.round((food.fiber || 0) * 10) / 10
      }
    };
  }

  getAllFoods() {
    return this.foods.map(f => f.name);
  }
}

module.exports = new FoodDatabase();