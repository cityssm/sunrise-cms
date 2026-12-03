export default function handler(request, response) {
    response.render('api/workdayTV', {
        apiKey: request.params.apiKey
    });
}
