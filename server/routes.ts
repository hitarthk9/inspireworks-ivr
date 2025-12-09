import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { initiateCallSchema } from "@shared/schema";
import { 
  plivoClient, 
  plivoPhoneNumber, 
  ivrStateStore, 
  generateXML,
  ENGLISH_AGENT_NUMBER,
  SPANISH_AGENT_NUMBER,
  AUDIO_URLS
} from "./plivo";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Health check endpoint
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Initiate outbound call
  app.post("/api/calls/initiate", async (req: Request, res: Response) => {
    try {
      const parseResult = initiateCallSchema.safeParse(req.body);
      
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid phone number", 
          details: parseResult.error.errors 
        });
      }

      const { phoneNumber } = parseResult.data;

      if (!plivoClient) {
        return res.status(500).json({ 
          error: "Plivo not configured",
          message: "Please set PLIVO_AUTH_ID and PLIVO_AUTH_TOKEN environment variables"
        });
      }

      // Get the base URL from the request
      const protocol = (Array.isArray(req.headers["x-forwarded-proto"]) ? req.headers["x-forwarded-proto"][0] : req.headers["x-forwarded-proto"]) || req.protocol;
      const host = (Array.isArray(req.headers["x-forwarded-host"]) ? req.headers["x-forwarded-host"][0] : req.headers["x-forwarded-host"]) || req.headers.host;
      const baseUrl = `${protocol}://${host}`;
      const answerUrl = `${baseUrl}/api/ivr/welcome`;
      const hangupUrl = `${baseUrl}/api/ivr/hangup`;

      // Make the outbound call
      // Note: Plivo requires a "from" number. If not configured, the call will fail
      // with an error message from Plivo about the caller ID.
      const response = await plivoClient.calls.create(
        plivoPhoneNumber || phoneNumber, // from (use configured number, or fallback to same as 'to')
        phoneNumber,      // to
        answerUrl,        // answer_url
        {
          answer_method: "POST",
          hangup_url: hangupUrl,
          hangup_method: "POST",
        }
      );

      // Initialize IVR state for this call
      const callUuid = Array.isArray(response.requestUuid) ? response.requestUuid[0] : response.requestUuid;
      if (callUuid) {
        ivrStateStore.set(callUuid, {
          currentLevel: "language_selection",
        });
      }

      res.json({
        callUuid: callUuid,
        message: "Call initiated successfully",
        status: "initiated",
      });
    } catch (error: any) {
      console.error("Error initiating call:", error);
      res.status(500).json({ 
        error: "Failed to initiate call",
        message: error.message || "Unknown error"
      });
    }
  });

  // IVR Welcome - Level 1: Language Selection
  app.post("/api/ivr/welcome", (req: Request, res: Response) => {
    const callUuid = req.body.CallUUID;
    
    // Initialize state
    if (callUuid) {
      ivrStateStore.set(callUuid, {
        currentLevel: "language_selection",
      });
    }

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    const xml = generateXML(`
      <GetDigits action="${baseUrl}/api/ivr/language" method="POST" timeout="10" numDigits="1" retries="2">
        <Speak voice="WOMAN">Welcome to InspireWorks. Press 1 for English. Press 2 for Spanish. Para español, presione 2.</Speak>
      </GetDigits>
      <Speak voice="WOMAN">We did not receive any input. Goodbye.</Speak>
      <Hangup/>
    `);

    res.set("Content-Type", "application/xml");
    res.send(xml);
  });

  // IVR Language Selection Handler
  app.post("/api/ivr/language", (req: Request, res: Response) => {
    const callUuid = req.body.CallUUID;
    const digits = req.body.Digits;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    let xml: string;

    if (digits === "1") {
      // English selected
      if (callUuid) {
        ivrStateStore.set(callUuid, {
          currentLevel: "action_selection",
          language: "english",
        });
      }

      xml = generateXML(`
        <GetDigits action="${baseUrl}/api/ivr/action" method="POST" timeout="10" numDigits="1" retries="2">
          <Speak voice="WOMAN">You selected English. Press 1 to hear a short audio message. Press 2 to connect to a live associate.</Speak>
        </GetDigits>
        <Speak voice="WOMAN">We did not receive any input. Goodbye.</Speak>
        <Hangup/>
      `);
    } else if (digits === "2") {
      // Spanish selected
      if (callUuid) {
        ivrStateStore.set(callUuid, {
          currentLevel: "action_selection",
          language: "spanish",
        });
      }

      xml = generateXML(`
        <GetDigits action="${baseUrl}/api/ivr/action" method="POST" timeout="10" numDigits="1" retries="2">
          <Speak voice="WOMAN" language="es-ES">Usted seleccionó español. Presione 1 para escuchar un mensaje de audio. Presione 2 para conectarse con un asociado.</Speak>
        </GetDigits>
        <Speak voice="WOMAN" language="es-ES">No recibimos ninguna entrada. Adiós.</Speak>
        <Hangup/>
      `);
    } else {
      // Invalid input - repeat menu with clear prompt
      xml = generateXML(`
        <Speak voice="WOMAN">Sorry, that was not a valid selection.</Speak>
        <GetDigits action="${baseUrl}/api/ivr/language" method="POST" timeout="10" numDigits="1" retries="2">
          <Speak voice="WOMAN">Please press 1 for English. Press 2 for Spanish. Para español, presione 2.</Speak>
        </GetDigits>
        <Speak voice="WOMAN">We did not receive a valid selection. Thank you for calling. Goodbye.</Speak>
        <Hangup/>
      `);
    }

    res.set("Content-Type", "application/xml");
    res.send(xml);
  });

  // IVR Action Selection Handler (Level 2)
  app.post("/api/ivr/action", (req: Request, res: Response) => {
    const callUuid = req.body.CallUUID;
    const digits = req.body.Digits;

    const state = callUuid ? ivrStateStore.get(callUuid) : undefined;
    const language = state?.language || "english";
    const isSpanish = language === "spanish";

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const baseUrl = `${protocol}://${host}`;

    let xml: string;

    if (digits === "1") {
      // Play audio message
      const audioUrl = isSpanish ? AUDIO_URLS.spanish.thankyou : AUDIO_URLS.english.thankyou;
      const message = isSpanish 
        ? "Reproduciendo su mensaje de audio. Gracias por llamar a InspireWorks. Adiós."
        : "Playing your audio message. Thank you for calling InspireWorks. Goodbye.";
      
      xml = generateXML(`
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>Playing audio message.</Speak>
        <Play>${audioUrl}</Play>
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${message}</Speak>
        <Hangup/>
      `);
    } else if (digits === "2") {
      // Transfer to associate based on language
      const agentNumber = isSpanish ? SPANISH_AGENT_NUMBER : ENGLISH_AGENT_NUMBER;
      const message = isSpanish
        ? "Conectándole con un asociado. Por favor espere."
        : "Connecting you to a live associate. Please hold.";
      const unavailableMsg = isSpanish
        ? "El asociado no está disponible. Adiós."
        : "The associate is not available. Goodbye.";

      xml = generateXML(`
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${message}</Speak>
        <Dial callerId="${plivoPhoneNumber}">
          <Number>${agentNumber}</Number>
        </Dial>
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${unavailableMsg}</Speak>
        <Hangup/>
      `);
    } else {
      // Invalid input - repeat menu with clear prompt
      const invalidMsg = isSpanish
        ? "Lo sentimos, esa no fue una selección válida."
        : "Sorry, that was not a valid selection.";
      const prompt = isSpanish
        ? "Por favor presione 1 para escuchar un mensaje de audio. Presione 2 para conectarse con un asociado."
        : "Please press 1 to hear an audio message. Press 2 to connect to an associate.";
      const timeoutMsg = isSpanish
        ? "No recibimos una selección válida. Gracias por llamar. Adiós."
        : "We did not receive a valid selection. Thank you for calling. Goodbye.";

      xml = generateXML(`
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${invalidMsg}</Speak>
        <GetDigits action="${baseUrl}/api/ivr/action" method="POST" timeout="10" numDigits="1" retries="2">
          <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${prompt}</Speak>
        </GetDigits>
        <Speak voice="WOMAN" ${isSpanish ? 'language="es-ES"' : ''}>${timeoutMsg}</Speak>
        <Hangup/>
      `);
    }

    res.set("Content-Type", "application/xml");
    res.send(xml);
  });

  // Hangup callback
  app.post("/api/ivr/hangup", (req: Request, res: Response) => {
    const callUuid = req.body.CallUUID;
    
    // Clean up IVR state
    if (callUuid) {
      ivrStateStore.delete(callUuid);
    }

    console.log("Call ended:", callUuid);
    res.status(200).send("OK");
  });

  // Get call status (for future real-time updates)
  app.get("/api/calls/:callUuid/status", (req: Request, res: Response) => {
    const { callUuid } = req.params;
    const state = ivrStateStore.get(callUuid);

    if (state) {
      res.json({
        callUuid,
        currentLevel: state.currentLevel,
        language: state.language,
        status: "active",
      });
    } else {
      res.json({
        callUuid,
        status: "unknown",
      });
    }
  });

  return httpServer;
}
