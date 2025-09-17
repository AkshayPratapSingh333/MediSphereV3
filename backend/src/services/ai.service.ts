import { GoogleGenerativeAI } from '@google/generative-ai'
import { Pinecone } from '@pinecone-database/pinecone'
import * as fs from 'fs'
import { prisma } from '../config/database'

export class AIService {
  private genAI: GoogleGenerativeAI
  private pinecone: Pinecone

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
    this.pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY!,
    })
  }

  async analyzeReport(reportData: {
    text?: string
    imageBuffer?: Buffer
    userId: string
    language: string
  }) {
    const model = this.genAI.getGenerativeModel({ model: "gemini-2.5-pro" })

    let prompt = `You are a medical AI assistant. Analyze the following medical report and provide insights. 
    IMPORTANT: Always recommend consulting with a healthcare professional for proper diagnosis and treatment.
    Respond in ${reportData.language} language.`

    const parts: any[] = [{ text: prompt }]

    if (reportData.text) {
      parts.push({ text: `Medical Report Text: ${reportData.text}` })
    }

    if (reportData.imageBuffer) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: reportData.imageBuffer.toString('base64')
        }
      })
    }

    const result = await model.generateContent(parts)
    const response = result.response
    const analysis = response.text()

    // Store in vector database for future reference
    await this.storeAnalysis(reportData.userId, analysis)

    return analysis
  }

  async chatWithAI(message: string, userId: string, language: string) {
    const model = this.genAI.getGenerativeModel({ model: "gemini-2.5-pro" })

    // Get previous context from vector store
    const context = await this.getRelevantContext(userId, message)

    const prompt = `You are a helpful medical AI assistant. Answer the user's question in ${language} language.
    Context from previous conversations and reports: ${context}
    
    User question: ${message}
    
    IMPORTANT: Always recommend consulting with a healthcare professional for proper medical advice.`

    const result = await model.generateContent(prompt)
    const response = result.response.text()

    // Store conversation for context
    await this.storeConversation(userId, message, response)

    return response
  }

  async speechToSpeech(audioBuffer: Buffer, userId: string, language: string) {
    // Use Gemini's speech-to-text
    const model = this.genAI.getGenerativeModel({ model: "gemini-2.5-pro" })
    
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: "audio/wav",
          data: audioBuffer.toString('base64')
        }
      },
      { text: "Convert this speech to text" }
    ])

    const text = result.response.text()
    
    // Get AI response
    const aiResponse = await this.chatWithAI(text, userId, language)
    
    // Convert response back to speech using Google TTS or similar
    // Implementation depends on your TTS service choice
    
    return {
      originalText: text,
      response: aiResponse,
      // audioResponse: audioBuffer // TTS output
    }
  }

  private async storeAnalysis(userId: string, analysis: string) {
    // Store in Pinecone for retrieval
    const index = this.pinecone.Index('medical-analysis')
    
    // Generate embeddings (you'd use a proper embedding model)
    const vector = await this.generateEmbedding(analysis)
    
    await index.upsert([{
      id: `${userId}-${Date.now()}`,
      values: vector,
      metadata: {
        userId,
        content: analysis,
        type: 'analysis',
        timestamp: Date.now()
      }
    }])
  }

  private async storeConversation(userId: string, question: string, answer: string) {
    const index = this.pinecone.Index('medical-analysis')
    
    const vector = await this.generateEmbedding(`${question} ${answer}`)
    
    await index.upsert([{
      id: `${userId}-conversation-${Date.now()}`,
      values: vector,
      metadata: {
        userId,
        question,
        answer,
        type: 'conversation',
        timestamp: Date.now()
      }
    }])
  }

  private async getRelevantContext(userId: string, query: string): Promise<string> {
    const index = this.pinecone.Index('medical-analysis')
    
    const queryVector = await this.generateEmbedding(query)
    
    const queryResponse = await index.query({
      vector: queryVector,
      topK: 5,
      filter: { userId },
      includeMetadata: true
    })

    return queryResponse.matches?.map(match => 
      match.metadata?.content || match.metadata?.answer
    ).join('\n') || ''
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    // This is a placeholder - you'd use a proper embedding model
    // like text-embedding-004 from Google or similar
    return new Array(1536).fill(0).map(() => Math.random())
  }
}