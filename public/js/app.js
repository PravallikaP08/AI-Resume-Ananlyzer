// RESULTS PAGE FUNCTIONALITY - Enhanced Version
if (document.getElementById("progressCircle")) {
  // Get data from localStorage
  const resultData = JSON.parse(localStorage.getItem('analysisResult'));
  
  if (resultData && resultData.success) {
    console.log('Analysis Results:', resultData);
    
    // Display score with animation
    let progress = 0;
    const targetScore = resultData.matchScore || 0;
    const circle = document.getElementById("progressCircle");
    const text = document.getElementById("scoreText");
    
    if (circle && text) {
      const interval = setInterval(() => {
        if (progress < targetScore) {
          progress++;
          const degrees = (progress / 100) * 360;
          
          // Change color based on score
          let color = '#667eea'; // Default purple
          if (progress >= 80) color = '#4CAF50'; // Green for high scores
          else if (progress >= 60) color = '#FF9800'; // Orange for medium
          else if (progress < 40) color = '#f44336'; // Red for low
          
          circle.style.background = 
            `conic-gradient(${color} ${degrees}deg, rgba(102, 126, 234, 0.2) ${degrees}deg)`;
          text.innerText = progress + "%";
        } else {
          clearInterval(interval);
        }
      }, 15);
    }

    // Populate matched skills
    const matchedContainer = document.getElementById("matchedTags");
    if (matchedContainer) {
      matchedContainer.innerHTML = '';
      
      if (resultData.skillsFound && resultData.skillsFound.length > 0) {
        resultData.skillsFound.forEach((skill, index) => {
          const tag = document.createElement("div");
          tag.className = "tag";
          tag.style.animationDelay = index * 0.05 + "s";
          tag.style.background = "linear-gradient(135deg, #4CAF50 0%, #45a049 100%)";
          tag.innerText = skill;
          matchedContainer.appendChild(tag);
        });
      } else {
        matchedContainer.innerHTML = '<div class="tag" style="background: #999;">No skills detected</div>';
      }
    }
    
    // Populate missing skills
    const missingContainer = document.getElementById("missingTags");
    if (missingContainer) {
      missingContainer.innerHTML = '';
      
      if (resultData.missingSkills && resultData.missingSkills.length > 0) {
        resultData.missingSkills.forEach((skill, index) => {
          const tag = document.createElement("div");
          tag.className = "tag";
          tag.style.animationDelay = index * 0.05 + "s";
          tag.style.background = "linear-gradient(135deg, #f44336 0%, #d32f2f 100%)";
          tag.innerText = skill;
          missingContainer.appendChild(tag);
        });
      } else {
        missingContainer.innerHTML = '<div class="tag" style="background: #4CAF50;">✨ Perfect match! No missing skills found</div>';
      }
    }

    // Populate suggestions
    const suggestionsContainer = document.getElementById("suggestions");
    if (suggestionsContainer) {
      suggestionsContainer.innerHTML = '';
      
      if (resultData.suggestions && resultData.suggestions.length > 0) {
        resultData.suggestions.forEach((suggestion, index) => {
          const suggestionEl = document.createElement("div");
          suggestionEl.className = "suggestion-item";
          suggestionEl.style.animation = `slideIn 0.3s ease ${index * 0.1}s forwards`;
          suggestionEl.style.opacity = "0";
          suggestionEl.style.background = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
          suggestionEl.style.color = "white";
          suggestionEl.style.padding = "12px 16px";
          suggestionEl.style.borderRadius = "8px";
          suggestionEl.style.marginBottom = "8px";
          suggestionEl.style.fontSize = "14px";
          suggestionEl.innerText = suggestion;
          suggestionsContainer.appendChild(suggestionEl);
        });
      } else {
        suggestionsContainer.innerHTML = '<div class="suggestion-item">No suggestions available</div>';
      }
    }

    // Show file info
    if (resultData.filename) {
      const fileInfo = document.createElement('div');
      fileInfo.style.textAlign = 'center';
      fileInfo.style.margin = '10px 0';
      fileInfo.style.fontSize = '12px';
      fileInfo.style.color = '#999';
      fileInfo.innerHTML = `Analyzed: ${resultData.filename}`;
      
      const container = document.querySelector('.container');
      if (container) {
        container.insertBefore(fileInfo, container.querySelector('a'));
      }
    }

  } else {
    // No data found or error
    console.error('No valid analysis data found');
    alert('No analysis data found. Please analyze a resume first.');
    window.location.href = 'upload.html';
  }
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateX(-10px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;
document.head.appendChild(style);