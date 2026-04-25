// server.js - Complete Backend Code

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = 5000;

// Enable middleware
app.use(cors()); // Allow frontend to connect
app.use(express.json());
app.use(express.static('public')); // Serve frontend files

// Create uploads folder if it doesn't exist
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

// ============================================
// SKILL DATABASE - Organized by job roles
// ============================================

const jobRoles = [
  {
    role: "Frontend Developer",
    skills: ["JavaScript", "React", "Vue", "Angular", "HTML", "CSS", "TypeScript", "Bootstrap", "Tailwind", "Redux"],
    description: "Builds user interfaces and web applications"
  },
  {
    role: "Backend Developer",
    skills: ["Node.js", "Python", "Java", "Express", "Django", "Spring Boot", "REST API", "SQL", "MongoDB", "PostgreSQL"],
    description: "Handles server-side logic and databases"
  },
  {
    role: "Full Stack Developer",
    skills: ["JavaScript", "React", "Node.js", "Express", "MongoDB", "HTML", "CSS", "REST API", "Git", "SQL"],
    description: "Works on both frontend and backend"
  },
  {
    role: "DevOps Engineer",
    skills: ["Docker", "Kubernetes", "Jenkins", "AWS", "Azure", "CI/CD", "Terraform", "Linux", "Bash", "Python"],
    description: "Manages deployment and infrastructure"
  },
  {
    role: "Data Scientist",
    skills: ["Python", "R", "SQL", "Machine Learning", "TensorFlow", "Pandas", "NumPy", "Data Visualization", "Statistics"],
    description: "Analyzes data and builds ML models"
  },
  {
    role: "Mobile Developer",
    skills: ["Android", "iOS", "Flutter", "React Native", "Swift", "Kotlin", "Java", "Mobile UI", "REST API"],
    description: "Builds mobile applications"
  }
];

// Flatten all skills for easy searching
const allSkills = [];
jobRoles.forEach(role => {
  role.skills.forEach(skill => {
    allSkills.push(skill.toLowerCase());
  });
});

// ============================================
// API ENDPOINT - /analyze (POST)
// ============================================

app.post('/analyze', upload.single('resume'), async (req, res) => {
  console.log('\n📥 Received resume analysis request');
  
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        error: 'Please upload a resume file' 
      });
    }

    // Get job description from request body
    const jobDescription = req.body.jobDescription || '';
    
    if (!jobDescription) {
      // Clean up uploaded file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ 
        success: false, 
        error: 'Please paste the job description' 
      });
    }

    console.log(`📄 File: ${req.file.originalname}`);
    console.log(`📝 Job Description: ${jobDescription.substring(0, 50)}...`);

    // Read the PDF file
    const dataBuffer = fs.readFileSync(req.file.path);
    
    // Extract text from PDF
    const pdfData = await pdfParse(dataBuffer);
    const resumeText = pdfData.text;
    
    console.log(`📄 Resume text extracted: ${resumeText.length} characters`);

    // Delete the uploaded file (clean up)
    fs.unlinkSync(req.file.path);
    console.log('🗑️ Temporary file deleted');

    // ============================================
    // ANALYZE RESUME - Find skills
    // ============================================
    
    const resumeLower = resumeText.toLowerCase();
    const jobLower = jobDescription.toLowerCase();
    
    // Find skills present in resume
    const skillsFound = [];
    allSkills.forEach(skill => {
      if (resumeLower.includes(skill)) {
        skillsFound.push(skill);
      }
    });
    
    // Remove duplicates and capitalize
    const uniqueSkillsFound = [...new Set(skillsFound)].map(skill => {
      return skill.charAt(0).toUpperCase() + skill.slice(1);
    });
    
    // Find skills required in job description
    const requiredSkills = [];
    allSkills.forEach(skill => {
      if (jobLower.includes(skill)) {
        requiredSkills.push(skill);
      }
    });
    
    // If job has no skills mentioned, use common skills
    if (requiredSkills.length < 3) {
      const commonSkills = ['javascript', 'python', 'react', 'node.js', 'html', 'css', 'git'];
      commonSkills.forEach(skill => requiredSkills.push(skill));
    }
    
    // Find missing skills (required but not in resume)
    const missingSkills = [];
    requiredSkills.forEach(skill => {
      if (!skillsFound.includes(skill)) {
        missingSkills.push(skill);
      }
    });
    
    // Format missing skills
    const uniqueMissingSkills = [...new Set(missingSkills)].map(skill => {
      return skill.charAt(0).toUpperCase() + skill.slice(1);
    });
    
    // ============================================
    // CALCULATE ATS SCORE
    // ============================================
    
    // Base score from skill match
    let skillMatchScore = 0;
    if (requiredSkills.length > 0) {
      const matchedCount = requiredSkills.length - missingSkills.length;
      skillMatchScore = (matchedCount / requiredSkills.length) * 60; // 60% weight
    }
    
    // Experience score
    let expScore = 0;
    if (/\d+\+?\s*years?/i.test(resumeText)) expScore += 15;
    if (/senior|lead|manager/i.test(resumeText)) expScore += 10;
    if (/junior|entry/i.test(resumeText)) expScore += 5;
    
    // Education score
    let eduScore = 0;
    if (/bachelor|degree|bs|be/i.test(resumeText)) eduScore += 10;
    if (/master|ms|mba/i.test(resumeText)) eduScore += 5;
    if (/certification|certified/i.test(resumeText)) eduScore += 5;
    
    // Project score
    let projectScore = 0;
    if (/project|portfolio|github/i.test(resumeText)) projectScore += 10;
    if (/\d+%|increased|decreased|improved/i.test(resumeText)) projectScore += 5;
    
    // Calculate total score (cap at 95)
    let totalScore = Math.round(skillMatchScore + expScore + eduScore + projectScore);
    totalScore = Math.min(95, totalScore);
    
    // ============================================
    // FIND SUITABLE JOB ROLES
    // ============================================
    
    const suitableRoles = [];
    
    jobRoles.forEach(job => {
      // Count how many job skills match resume skills
      let matchCount = 0;
      job.skills.forEach(skill => {
        if (skillsFound.includes(skill.toLowerCase())) {
          matchCount++;
        }
      });
      
      const matchPercentage = (matchCount / job.skills.length) * 100;
      
      if (matchPercentage >= 40) { // If matches 40% or more skills
        suitableRoles.push({
          role: job.role,
          match: Math.round(matchPercentage),
          description: job.description,
          matchedSkills: matchCount,
          totalSkills: job.skills.length
        });
      }
    });
    
    // Sort by match percentage (highest first)
    suitableRoles.sort((a, b) => b.match - a.match);
    
    // ============================================
    // GENERATE PERSONALIZED SUGGESTIONS
    // ============================================
    
    const suggestions = [];
    
    // Score-based suggestion
    if (totalScore >= 80) {
      suggestions.push("🌟 Your resume is very strong! You're a great fit for the roles mentioned.");
    } else if (totalScore >= 60) {
      suggestions.push("📈 Good resume! With a few improvements, you can increase your chances.");
    } else {
      suggestions.push("💪 Your resume has potential. Focus on adding the missing skills below.");
    }
    
    // Missing skills suggestion
    if (uniqueMissingSkills.length > 0) {
      suggestions.push(`🔑 Add these missing skills to your resume: ${uniqueMissingSkills.slice(0, 5).join(', ')}`);
    }
    
    // Job role suggestions
    if (suitableRoles.length > 0) {
      suggestions.push(`🎯 You're best suited for: ${suitableRoles[0].role} (${suitableRoles[0].match}% match)`);
      if (suitableRoles.length > 1) {
        suggestions.push(`📊 Also consider: ${suitableRoles[1].role} (${suitableRoles[1].match}% match)`);
      }
    }
    
    // Experience suggestion
    if (!/\d+\+?\s*years?/i.test(resumeText)) {
      suggestions.push("⏳ Add your years of experience (e.g., '5 years of React development')");
    }
    
    // Project suggestion
    if (!/project|github|portfolio/i.test(resumeText)) {
      suggestions.push("🚀 Add a 'Projects' section with links to your GitHub/portfolio");
    }
    
    // Metrics suggestion
    if (!/\d+%|increased|decreased|improved/i.test(resumeText)) {
      suggestions.push("📊 Quantify your achievements (e.g., 'Improved performance by 30%')");
    }
    
    // Formatting suggestion
    if (resumeText.split('\n').some(line => line.length > 100)) {
      suggestions.push("📄 Simplify your resume format - avoid tables and columns for better ATS reading");
    }
    
    // ============================================
    // SEND RESPONSE BACK TO FRONTEND
    // ============================================
    
    const result = {
      success: true,
      matchScore: totalScore,
      skillsFound: uniqueSkillsFound.slice(0, 15), // Limit to 15 skills
      missingSkills: uniqueMissingSkills.slice(0, 10), // Limit to 10 missing skills
      suitableRoles: suitableRoles.slice(0, 3), // Top 3 roles
      suggestions: suggestions.slice(0, 6), // Top 6 suggestions
      filename: req.file.originalname
    };
    
    console.log('✅ Analysis complete!');
    console.log(`📊 Score: ${totalScore}%`);
    console.log(`📊 Skills found: ${uniqueSkillsFound.length}`);
    console.log(`📊 Missing skills: ${uniqueMissingSkills.length}`);
    
    res.json(result);

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    // Clean up file if error occurred
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to analyze resume. Please try again.' 
    });
  }
});

// ============================================
// TEST ENDPOINT
// ============================================

app.get('/health', (req, res) => {
  res.json({ 
    status: 'Server is running!', 
    port: PORT,
    message: 'Ready to analyze resumes!'
  });
});

// ============================================
// START THE SERVER
// ============================================

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(50));
  console.log('🚀 SERVER STARTED SUCCESSFULLY!');
  console.log('='.repeat(50));
  console.log(`📍 Server URL: http://localhost:${PORT}`);
  console.log(`📊 Analyze API: http://localhost:${PORT}/analyze`);
  console.log(`🩺 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 Upload page: http://localhost:${PORT}/upload.html`);
  console.log('='.repeat(50) + '\n');
});