import { app, InvocationContext, output } from '@azure/functions';

// Define el output binding para Web PubSub (con propiedad 'name')
const webPubSubOutput = output.webPubSub({
    name: 'webPubSubOutput', // ¡Nombre requerido para el binding!
    hub: "chatprivado-pasee",
    connection: process.env.WEB_PUBSUB_CONNECTION_STRING
});

export async function messageHandler(message: unknown, context: InvocationContext): Promise<void> {
    // Asume que el mensaje sigue la estructura { from, to, text }
    const { from, to, text } = message as { from: string; to: string; text: string };

    if (!from || !to || !text) {
        context.error("Mensaje incompleto. Se descarta.");
        return;
    }

    context.log(`Reenviando mensaje de ${from} a ${to}`);

    // Envía el mensaje a los grupos (usando el output binding)
    context.extraOutputs.set(webPubSubOutput, [
        {
            groupName: `private:${from}:${to}`,
            data: { from, to, text },
            dataType: "json"
        },
        {
            groupName: `private:${to}:${from}`,
            data: { from, to, text },
            dataType: "json"
        }
    ]);
}

