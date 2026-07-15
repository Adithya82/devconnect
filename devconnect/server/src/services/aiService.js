import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Gemini SDK
let genAI = null;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'mock_gemini_api_key_replace_this') {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

// Helper to check if AI is configured
const isAiConfigured = () => {
  return genAI !== null;
};

// @desc    Generate project description based on tags and outline details
export const generateProjectDescription = async (title, tags, goal) => {
  const prompt = `You are an expert technical product manager. Generate a professional and compelling project description for a developer collaboration platform.
  Project Title: ${title}
  Tech Stack / Tags: ${tags.join(', ')}
  Main Goal / Concept: ${goal}
  Provide a detailed description of about 200-300 words with sections for 'Overview', 'Key Challenges Solved', and 'Target Audience'. Output in clear Markdown.`;

  if (!isAiConfigured()) {
    console.warn('[Gemini AI] Using Mock AI for project description.');
    return `### Overview
**${title}** is a state-of-the-art collaboration space tailored for developers. By incorporating technologies like ${tags.join(', ')}, it provides a robust platform for engineering teams to build projects efficiently.

### Key Challenges Solved
- **Team Coordination**: Smoothly connects developers with project goals, streamlining communication.
- **Modern Workflow**: Facilitates easy resource sharing and repository linking.

### Target Audience
Geared toward open-source contributors, team leads, and developers looking to showcase their technical stack.`;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
};

// @desc    Generate README.md content for a project
export const generateREADME = async (title, description, tags) => {
  const prompt = `Generate a production-quality, comprehensive README.md file in Markdown for a software project.
  Project Name: ${title}
  Description: ${description}
  Tech Stack: ${tags.join(', ')}
  Include standard sections: Title, Badge concepts, Features List, Architecture/Directory structure overview, Installation instructions, Usage guide, and License.`;

  if (!isAiConfigured()) {
    console.warn('[Gemini AI] Using Mock AI for README.');
    return `# ${title}

${description}

## Tech Stack
- ${tags.join('\n- ')}

## Features
- **Real-Time Integration**: Direct sockets for chat and notifications.
- **Docker Support**: Containerized services.
- **Productivity Dashboards**: Visual charts tracking board statuses.

## Installation
\`\`\`bash
# Install dependencies
npm install
# Run development server
npm run dev
\`\`\`

## License
MIT`;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
};

// @desc    Explain code snippet
export const explainCode = async (codeSnippet) => {
  const prompt = `You are a Principal Software Engineer. Explain the following code snippet line-by-line and give a summary of its time/space complexity, potential issues/bugs, and recommended improvements:
  \`\`\`
  ${codeSnippet}
  \`\`\`
  Ensure the output is in clean Markdown format.`;

  if (!isAiConfigured()) {
    console.warn('[Gemini AI] Using Mock AI for code explanation.');
    return `### Code Explanation
The provided code snippet implements a standard operation on your data structure.

### Complexity
- **Time Complexity**: \\(O(N)\\) where \\(N\\) is the input size.
- **Space Complexity**: \\(O(1)\\) auxiliary space.

### Suggested Enhancements
1. **Input Validation**: Check for null values to avoid unexpected reference errors.
2. **Error Handling**: Wrap inside a try-catch block for robust error reporting.`;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
};

// @desc    Summarize task requirements and comments
export const summarizeTask = async (title, description, comments = []) => {
  const commentsText = comments.map(c => `[${c.user}]: ${c.content}`).join('\n');
  const prompt = `Summarize the following software development task and compile key action items based on comments and discussions.
  Task Title: ${title}
  Description: ${description}
  Discussion Comments:
  ${commentsText}
  Provide a concise summary and a clear list of actionable Todo items.`;

  if (!isAiConfigured()) {
    console.warn('[Gemini AI] Using Mock AI for task summary.');
    return `### Task Summary
The task **${title}** focuses on completing the implementation of features outlined in the description.

### Action Items
- [ ] Review technical constraints.
- [ ] Incorporate suggestions raised in discussions.
- [ ] Validate implementation changes with automated tests.`;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const result = await model.generateContent(prompt);
  const response = result.response;
  return response.text();
};
