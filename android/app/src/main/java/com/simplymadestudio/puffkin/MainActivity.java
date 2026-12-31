package com.simplymadestudio.puffkin;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

// Puffkin is the website, bundled and run offline in Capacitor's WebView.
// App-only behaviour (Back button order, safe areas, status bar) lives in the web code
// behind IS_APP (js/platform.js, js/native.js).
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Draw behind the phone's bars on every Android version, as Android 15 and later always do (1.1.3).
        // Before, on Android 14 and older with a recent WebView, the window kept clear of the bars AND the page left
        // room for them (SystemBars hands it the sizes): the same space twice, at the top and at the bottom.
        // The see-through bars are in the theme (values/styles.xml). Not EdgeToEdge.enable: it uses bar calls that
        // Android 15 has retired.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    }
}
