package org.physiomotion.demo;

import android.app.Activity;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.util.Set;

// Keep only the newest cue while the device engine starts.
final class CoachSpeech {
    private TextToSpeech engine;
    private boolean ready, failed, closed;
    private String pending = "";
    private int generation;
    private final Runnable failure;

    CoachSpeech(Activity owner, Runnable failure) {
        this.failure = failure;
        try {
            engine = new TextToSpeech(owner.getApplicationContext(), status ->
                new android.os.Handler(owner.getMainLooper()).post(() -> init(owner, status)));
        } catch (RuntimeException e) { failed = true; }
    }

    private void init(Activity owner, int status) {
        if (closed) return;
        try {
            Set<Voice> voices = status == TextToSpeech.SUCCESS ? engine.getVoices() : null;
            Voice best = null;
            if (voices != null) for (Voice voice : voices) {
                if (!"en".equals(voice.getLocale().getLanguage()) || voice.isNetworkConnectionRequired()
                    || voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (best == null || voice.getQuality() > best.getQuality()) best = voice;
            }
            if (best != null && engine.setVoice(best) == TextToSpeech.SUCCESS) {
                engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    public void onStart(String id) {}
                    public void onDone(String id) {}
                    public void onError(String id) {
                        owner.runOnUiThread(() -> {
                            if (!closed && String.valueOf(generation).equals(id)) failure.run();
                        });
                    }
                });
                ready = true;
                if (say(pending)) return;
            }
        } catch (RuntimeException ignored) {}
        failed = true;
        if (!pending.isEmpty()) failure.run();
    }

    boolean say(String text) {
        generation++;
        pending = text;
        if (!ready || closed) return !failed && !closed;
        try {
            if (text.isEmpty()) return engine.stop() == TextToSpeech.SUCCESS;
            return engine.speak(text, TextToSpeech.QUEUE_FLUSH, null,
                String.valueOf(generation)) == TextToSpeech.SUCCESS;
        } catch (RuntimeException e) { return false; }
    }

    void close() {
        closed = true;
        if (engine != null) engine.shutdown();
    }
}
