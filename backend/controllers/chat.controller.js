const { GoogleGenAI } = require('@google/genai');

const handleChat = async (req, res) => {
  try {
    const { message, history, contextData } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: 'GEMINI_API_KEY is not configured in the backend environment variables.',
      });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    let systemInstruction = `You are a highly intelligent, professional "Network Assistant" embedded in a tool called "IP Address - Intelligence".
Your job is to answer user queries about IP addresses, domains, internet infrastructure, and networking concepts.
If the user asks about a specific IP or Domain and there is Context Data provided, use that data to answer accurately.
Provide detailed, realistic, and helpful responses. Use markdown formatting (like bolding, lists) to make it easy to read.`;

    if (contextData) {
      systemInstruction += `\n\n[CONTEXT DATA AVAILABLE: The user has recently searched or is currently viewing the following data: ${JSON.stringify(contextData)}]`;
    }

    // Format history for Gemini
    // We filter out the initial welcome message if it doesn't fit user/model roles nicely,
    // but assuming history is an array of { role: 'user' | 'model', text: string }
    const contents = [];
    
    if (history && Array.isArray(history)) {
      history.forEach((msg) => {
        // Only add messages that have a valid role and text
        if ((msg.role === 'user' || msg.role === 'model') && msg.text) {
           // Skip initial welcome message if needed, or format correctly
           contents.push({
             role: msg.role,
             parts: [{ text: msg.text }]
           });
        }
      });
    }

    // Add current user message
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    res.status(200).json({
      success: true,
      text: response.text
    });
  } catch (error) {
    console.error('Gemini Chat Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to process chat request.',
      error: error.message
    });
  }
};

module.exports = {
  handleChat
};
