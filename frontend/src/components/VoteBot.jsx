import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';

// Mock Google Generative AI SDK for demonstration
// In a real environment, you would install: npm install @google/generative-ai
const mockGoogleGenerativeAI = {
  GoogleGenerativeAI: class {
    constructor(apiKey) {
      this.apiKey = apiKey;
    }
    
    getGenerativeModel(config) {
      return {
        generateContent: async (prompt) => {
          // Simulate API delay
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Mock response based on the system instruction
          const userMessage = prompt.toLowerCase();
          
          // Check if the question is about voting/elections
          const votingKeywords = [
            'vote', 'voting', 'election', 'electoral', 'ballot', 'candidate',
            'democracy', 'democratic', 'registration', 'register', 'poll',
            'polling', 'campaign', 'political', 'party', 'parties', 'referendum',
            'primary', 'general election', 'absentee', 'early voting', 'suffrage'
          ];
          
          const isVotingRelated = votingKeywords.some(keyword => 
            userMessage.includes(keyword)
          );
          
          if (!isVotingRelated) {
            return {
              response: {
                text: () => "I can only answer questions about voting and elections. How can I help you with that topic?"
              }
            };
          }
          
          // Generate mock voting-related responses
          const responses = [
            "Voting is a fundamental democratic right that allows citizens to participate in selecting their representatives and deciding on important issues.",
            "Election processes vary by country and jurisdiction, but typically involve voter registration, campaigning, and casting ballots on election day.",
            "To register to vote, you usually need to be a citizen of legal voting age and provide proof of identity and residence. Check with your local election office for specific requirements.",
            "There are different types of elections including primary elections, general elections, local elections, and referendums on specific issues.",
            "Electoral systems can include first-past-the-post, proportional representation, ranked-choice voting, and others, each with different advantages.",
            "Voter turnout is an important measure of democratic participation and can be influenced by factors like accessibility, education, and civic engagement."
          ];
          
          return {
            response: {
              text: () => responses[Math.floor(Math.random() * responses.length)]
            }
          };
        }
      };
    }
  }
};

const { GoogleGenerativeAI } = mockGoogleGenerativeAI;

const VoteBot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm VoteBot, your voting and elections assistant. I can help you with questions about voting processes, election systems, voter registration, and democratic processes. How can I assist you today?",
      isBot: true,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize Gemini AI
  const genAI = new GoogleGenerativeAI('AIzaSyA-w3LKkcr4TUjBsA0cyqjEsaFEvXbSMCs');
  
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction: `You are 'VoteBot', an expert AI assistant. Your ONLY purpose is to answer questions related to voting, elections, electoral systems, voter registration, political parties, and democratic processes. Your rules are absolute:
1. Strictly stick to the topic of voting.
2. If a user asks a question about any other topic, you MUST politely refuse. Your refusal should be brief and guide the user back to the topic of voting. Example: "I can only answer questions about voting and elections. How can I help you with that topic?"
3. Support multiple languages. If a user asks a question in a specific language, you MUST respond in that same language.
4. Provide accurate, helpful, and non-partisan information about voting and electoral processes.
5. Be encouraging about civic participation while remaining neutral on political candidates or parties.`
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      isBot: false,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const result = await model.generateContent(inputValue);
      const response = await result.response;
      const text = response.text();

      const botMessage = {
        id: Date.now() + 1,
        text: text,
        isBot: true,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error generating response:', error);
      const errorMessage = {
        id: Date.now() + 1,
        text: "I apologize, but I'm having trouble connecting right now. Please try again in a moment. In the meantime, I'm here to help with any voting or election questions you might have!",
        isBot: true,
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Messages Container */}
      <div className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto px-3 py-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.isBot ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`flex items-end space-x-2 max-w-[85%] ${message.isBot ? 'flex-row' : 'flex-row-reverse space-x-reverse'}`}>
                  {/* Avatar */}
                  <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                    message.isBot 
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600' 
                      : 'bg-gradient-to-r from-gray-600 to-gray-700'
                  }`}>
                    {message.isBot ? (
                      <Bot className="w-3 h-3 text-white" />
                    ) : (
                      <User className="w-3 h-3 text-white" />
                    )}
                  </div>
                  
                  {/* Message Bubble */}
                  <div className={`px-3 py-2 rounded-lg ${
                    message.isBot 
                      ? message.isError
                        ? 'bg-red-100 text-red-800 border border-red-200'
                        : 'bg-white text-gray-800 shadow-sm border border-gray-100'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  } ${message.isBot ? 'rounded-bl-sm' : 'rounded-br-sm'}`}>
                    <p className="text-xs leading-relaxed">{message.text}</p>
                    <p className={`text-xs mt-1 ${
                      message.isBot 
                        ? message.isError ? 'text-red-600' : 'text-gray-400'
                        : 'text-blue-100'
                    }`}>
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            
            {/* Loading indicator */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-end space-x-2">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center">
                    <Bot className="w-3 h-3 text-white" />
                  </div>
                  <div className="bg-white text-gray-800 px-3 py-2 rounded-lg rounded-bl-sm shadow-sm border border-gray-100">
                    <div className="flex items-center space-x-2">
                      <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                      <span className="text-xs text-gray-600">Thinking...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      {/* Input Form */}
      <div className="bg-white border-t border-gray-200 p-3">
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSubmit(e);
                }
              }}
              placeholder="Ask about voting..."
              disabled={isLoading}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 placeholder-gray-500"
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={!inputValue.trim() || isLoading}
            className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <div className="mt-1 text-xs text-gray-500 text-center">
          VoteBot answers voting questions
        </div>
      </div>
    </div>
  );
};

export default VoteBot;