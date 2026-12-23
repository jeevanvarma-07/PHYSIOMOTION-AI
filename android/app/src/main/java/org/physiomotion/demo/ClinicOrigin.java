package org.physiomotion.demo;

import java.net.URI;
import java.util.Locale;

final class ClinicOrigin {
    static String parse(String value) {
        if (value == null) return null;
        try {
            URI uri = URI.create(value.trim());
            String host = uri.getHost();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null ||
                uri.getRawUserInfo()!=null || uri.getRawQuery()!=null || uri.getRawFragment()!=null ||
                !(uri.getRawPath().isEmpty() || uri.getRawPath().equals("/")) ||
                (uri.getPort()!=-1 && uri.getPort()!=443) ||
                !host.matches("[A-Za-z0-9.-]+[.][A-Za-z]{2,63}")) return null;
            return "https://" + host.toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException e) { return null; }
    }
}
