from ipaddress import ip_address
from django.http import HttpResponseBadRequest

class ClientAddress:
    """Use the address overwritten by the private Caddy proxy for throttling."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        try:
            request.META["REMOTE_ADDR"] = str(ip_address(request.headers.get("X-Real-IP", "")))
        except ValueError:
            return HttpResponseBadRequest()
        return self.get_response(request)
