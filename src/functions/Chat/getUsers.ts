import { HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { getDbConnection } from "../dbConnection";

export async function getUsers(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
    try {
        context.log(`Http function processed request for url "${request.url}"`);
        let pool = await getDbConnection();
        context.log("Connected to database");

        // Obtiene una lista de todos los becarios
        let result = await pool.request()
            .query("SELECT becario_id, persona_id, no_cuenta FROM becario");
        context.log("Consulta ejecutada con éxito");

        let responseData = JSON.stringify(result.recordset);

        return {
            body: responseData,
            headers: {
                'Content-Type': 'application/json'
            }
        };
    } catch (error) {
        context.log(`Error: ${error}`);
        return {
            status: 500,
            body: 'Internal Server Error'
        };
    }
};


