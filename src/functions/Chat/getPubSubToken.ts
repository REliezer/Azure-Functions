import { HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { WebPubSubServiceClient } from "@azure/web-pubsub";
import { authMiddleware } from "../auth/authMiddleware";
import * as jwt from "jsonwebtoken";

const connectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;
const hubName = "chatprivado-pasee";

export async function getPubSubToken(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
    const authHeader = request.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return { status: 403, body: JSON.stringify({ error: "Token requerido", state: false }) };
    }
    
    const token = authHeader.split(" ")[1];
    context.log(`Token: ${token}`);

    let decoded: any;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET!);
        context.log(`Decoded token: ${JSON.stringify(decoded)}`);
    } catch (err) {
        return { status: 401, body: 'Token inválido o expirado' };
    }

    const userId = decoded.no_cuenta;
    context.log(`User ID: ${userId}`);
    if (!userId) {
        return { status: 400, body: JSON.stringify({ error: "Token sin información de usuario" }) };
    }

    let body: { targetUserId?: string };
    try {
        body = await request.json() as { targetUserId?: string };
    } catch (err) {
        return { status: 400, body: JSON.stringify({ error: "Cuerpo de solicitud inválido" }) };
    }

    const targetUserId = body.targetUserId;
    if (!targetUserId || typeof targetUserId !== "string") {
        return { status: 400, body: JSON.stringify({ error: "targetUserId es requerido y debe ser un string" }) };
    }

    const serviceClient = new WebPubSubServiceClient(connectionString as string, hubName);
    const groupName = `private:${userId}:${targetUserId}`;

    const tokenResponse  = await serviceClient.getClientAccessToken({
        userId,
        roles: [
            `webpubsub.sendToGroup.${groupName}`, 
            `webpubsub.joinLeaveGroup.${groupName}`
        ]
    });

    return {
        status: 200,
        jsonBody: {
            url: tokenResponse.url
        }
    };
};

export default getPubSubToken;
