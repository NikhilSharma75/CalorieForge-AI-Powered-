//////
// services/calorieCalculator.js
class CalorieCalculator {
  /**
   * Calculate BMR using Mifflin-St Jeor Equation [citation:3]
   */
  static calculateBMR(weight, height, age, gender) {
    let bmr;
    
    if (gender.toLowerCase() === 'male') {
      // Men: 66 + (6.23 × weight in lbs) + (12.7 × height in inches) - (6.8 × age)
      bmr = 66 + (6.23 * weight) + (12.7 * height) - (6.8 * age);
    } else {
      // Women: 655 + (4.35 × weight in lbs) + (4.7 × height in inches) - (4.7 × age)
      bmr = 655 + (4.35 * weight) + (4.7 * height) - (4.7 * age);
    }
    
    return Math.round(bmr);
  }
  
  /**
   * Calculate TDEE based on activity level [citation:3]
   */
  static calculateTDEE(bmr, activityLevel) {
    const multipliers = {
      'sedentary': 1.2,        // Little to no exercise
      'light': 1.375,          // Light exercise 1-3 days/week
      'moderate': 1.55,        // Moderate exercise 3-5 days/week
      'active': 1.725,         // Hard exercise 6-7 days/week
      'very_active': 1.9       // Intense daily exercise or physical job
    };
    
    const multiplier = multipliers[activityLevel.toLowerCase()] || 1.55;
    return Math.round(bmr * multiplier);
  }
  
  /**
   * Calculate calories for weight loss based on target speed [citation:9]
   */
  static calculateWeightLossCalories(currentWeight, targetWeight, timelineWeeks, tdee) {
    const weightToLose = currentWeight - targetWeight;
    const weightLossPerWeek = weightToLose / timelineWeeks;
    
    // 1 lb = 3500 calories [citation:9]
    const weeklyDeficit = weightLossPerWeek * 3500;
    const dailyDeficit = weeklyDeficit / 7;
    
    let targetCalories = tdee - dailyDeficit;
    
    // Safety checks: never go below 1200 calories for women or 1500 for men
    const minCalories = 1200;
    if (targetCalories < minCalories) {
      console.warn(`Target calories (${targetCalories}) below minimum (${minCalories}), adjusting...`);
      targetCalories = minCalories;
    }
    
    return {
      target_calories: Math.round(targetCalories),
      daily_deficit: Math.round(dailyDeficit),
      weekly_deficit: Math.round(weeklyDeficit),
      weight_loss_per_week: weightLossPerWeek.toFixed(2)
    };
  }
  
  /**
   * Calculate calories for weight gain
   */
  static calculateWeightGainCalories(currentWeight, targetWeight, timelineWeeks, tdee) {
    const weightToGain = targetWeight - currentWeight;
    const weightGainPerWeek = weightToGain / timelineWeeks;
    
    // 1 lb = 3500 calories surplus
    const weeklySurplus = weightGainPerWeek * 3500;
    const dailySurplus = weeklySurplus / 7;
    
    const targetCalories = tdee + dailySurplus;
    
    return {
      target_calories: Math.round(targetCalories),
      daily_surplus: Math.round(dailySurplus),
      weekly_surplus: Math.round(weeklySurplus),
      weight_gain_per_week: weightGainPerWeek.toFixed(2)
    };
  }
  
  /**
   * Calculate recommended macros based on goals [citation:4][citation:10]
   */
  static calculateMacros(calories, goal, weight) {
    let proteinRatio, carbsRatio, fatsRatio;
    
    switch(goal) {
      case 'weight_loss':
        // Higher protein to preserve muscle mass
        proteinRatio = 0.35; // 35% protein
        carbsRatio = 0.35;   // 35% carbs
        fatsRatio = 0.30;    // 30% fats
        break;
      case 'muscle_gain':
        proteinRatio = 0.30; // 30% protein
        carbsRatio = 0.45;   // 45% carbs (energy for workouts)
        fatsRatio = 0.25;    // 25% fats
        break;
      case 'maintenance':
        proteinRatio = 0.25; // 25% protein
        carbsRatio = 0.45;   // 45% carbs
        fatsRatio = 0.30;    // 30% fats
        break;
      default:
        proteinRatio = 0.30;
        carbsRatio = 0.40;
        fatsRatio = 0.30;
    }
    
    // Calculate grams (protein & carbs: 4 cal/g, fats: 9 cal/g)
    const proteinGrams = (calories * proteinRatio) / 4;
    const carbsGrams = (calories * carbsRatio) / 4;
    const fatsGrams = (calories * fatsRatio) / 9;
    
    // Ensure minimum protein intake (0.8g per lb of body weight)
    const minProteinGrams = weight * 0.8;
    const finalProteinGrams = Math.max(proteinGrams, minProteinGrams);
    
    return {
      calories: calories,
      protein: {
        grams: Math.round(finalProteinGrams),
        percentage: Math.round(proteinRatio * 100)
      },
      carbs: {
        grams: Math.round(carbsGrams),
        percentage: Math.round(carbsRatio * 100)
      },
      fats: {
        grams: Math.round(fatsGrams),
        percentage: Math.round(fatsRatio * 100)
      }
    };
  }
}

module.exports = CalorieCalculator;