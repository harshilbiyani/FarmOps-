package `in`.agribridge.mobile

import android.app.Activity
import android.os.Bundle
import android.graphics.*
import android.graphics.drawable.ColorDrawable
import android.view.MotionEvent
import android.view.View
import kotlin.math.min

/**
 * Small, dependency-free Android demo surface. The production implementation will
 * bind these states to the same API as the web app; this version intentionally
 * keeps the farmer and transporter handoff tappable without a network account.
 */
class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setBackgroundDrawable(ColorDrawable(PAPER))
        setContentView(BridgeView())
    }

    private inner class BridgeView : View(this@MainActivity) {
        private val ink = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = INK }
        private val green = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = GREEN }
        private val paleGreen = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = PALE_GREEN }
        private val yellow = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = YELLOW }
        private val orange = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = ORANGE }
        private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = LINE; style = Paint.Style.STROKE; strokeWidth = dp(1f) }
        private var transporter = false
        private var requested = false
        private var cta = RectF()
        private var roleToggle = RectF()

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            canvas.drawColor(PAPER)
            val width = width.toFloat()
            val pad = dp(20f)
            drawTopFolk(canvas, width)
            label(canvas, if (transporter) "TRANSPORTER VIEW" else "FARMER VIEW", pad, dp(43f), 12f, GREEN, true)
            title(canvas, if (transporter) "Today's runs" else "Namaste, Ravi.", pad, dp(76f), 30f, INK)
            label(canvas, if (transporter) "Two requests close to Nashik" else "Your harvest, connected", pad, dp(100f), 15f, MUTED, false)

            roleToggle = RectF(width - dp(124f), dp(29f), width - pad, dp(59f))
            rounded(canvas, roleToggle, dp(15f), if (transporter) GREEN else PALE_GREEN)
            label(canvas, if (transporter) "Switch to farm" else "Switch to rides", roleToggle.centerX(), dp(48f), 11f, if (transporter) PAPER else GREEN, true, center = true)

            val story = RectF(pad, dp(126f), width - pad, dp(289f))
            rounded(canvas, story, dp(20f), GREEN)
            drawFolkField(canvas, story)
            label(canvas, if (transporter) "NEXT PICK-UP" else "YOUR NEXT STEP", story.left + dp(18f), story.top + dp(31f), 11f, PAPER, true)
            title(canvas, if (transporter) "Tomatoes to Pune" else "Tomatoes are ready.", story.left + dp(18f), story.top + dp(67f), 25f, PAPER)
            label(canvas, if (transporter) "1,500 kg · Nashik · 18 km away" else "1,500 kg · Nashik · Grade A", story.left + dp(18f), story.top + dp(92f), 14f, 0xE6FFFFFF.toInt(), false)
            cta = RectF(story.left + dp(18f), story.bottom - dp(49f), story.left + dp(155f), story.bottom - dp(15f))
            rounded(canvas, cta, dp(17f), YELLOW)
            label(canvas, if (transporter) "Accept run" else if (requested) "Ride requested" else "Plan a ride", cta.centerX(), cta.centerY() + dp(4f), 13f, INK, true, center = true)
            drawCropMedallion(canvas, story.right - dp(76f), story.bottom - dp(78f), dp(51f))

            val sectionY = dp(329f)
            title(canvas, if (transporter) "Nearby requests" else "A look at the mandis", pad, sectionY, 22f, INK)
            label(canvas, if (transporter) "Demo route data" else "Sample prices · today", width - pad, sectionY, 12f, MUTED, false, right = true)
            if (transporter) {
                runRow(canvas, RectF(pad, dp(352f), width - pad, dp(422f)), "Nashik → Pune", "Tomato · 1,500 kg", "₹3,200")
                runRow(canvas, RectF(pad, dp(434f), width - pad, dp(504f)), "Sinnar → Mumbai", "Onion · 900 kg", "₹4,700")
            } else {
                marketRow(canvas, RectF(pad, dp(352f), width - pad, dp(422f)), "Pune", "Gultekdi APMC", "₹32", "+2.40")
                marketRow(canvas, RectF(pad, dp(434f), width - pad, dp(504f)), "Mumbai", "Vashi APMC", "₹34", "+1.80")
            }

            val note = RectF(pad, dp(528f), width - pad, dp(610f))
            rounded(canvas, note, dp(16f), 0xFFF3E8B7.toInt())
            drawSmallFlower(canvas, note.left + dp(24f), note.top + dp(28f), dp(14f))
            title(canvas, if (transporter) "Keep everyone updated" else "Follow every hand-off", note.left + dp(48f), note.top + dp(30f), 16f, INK)
            label(canvas, if (transporter) "Pickup, arrival and payout are visible to the farm." else "Your buyer sees pickup, travel and arrival in one place.", note.left + dp(48f), note.top + dp(53f), 13f, MUTED, false)
            drawBottomNav(canvas, width)
        }

        override fun onTouchEvent(event: MotionEvent): Boolean {
            if (event.action != MotionEvent.ACTION_UP) return true
            when {
                roleToggle.contains(event.x, event.y) -> { transporter = !transporter; requested = false; invalidate() }
                cta.contains(event.x, event.y) -> { requested = !requested; invalidate() }
            }
            return true
        }

        private fun marketRow(canvas: Canvas, r: RectF, city: String, mandi: String, price: String, trend: String) {
            rounded(canvas, r, dp(15f), WHITE); canvas.drawRoundRect(r, dp(15f), dp(15f), line)
            drawSmallFlower(canvas, r.left + dp(29f), r.centerY(), dp(14f))
            title(canvas, city, r.left + dp(55f), r.top + dp(29f), 17f, INK)
            label(canvas, mandi, r.left + dp(55f), r.top + dp(49f), 12f, MUTED, false)
            title(canvas, price, r.right - dp(19f), r.top + dp(30f), 19f, GREEN, right = true)
            label(canvas, trend, r.right - dp(19f), r.top + dp(49f), 12f, GREEN, true, right = true)
        }
        private fun runRow(canvas: Canvas, r: RectF, route: String, detail: String, price: String) {
            rounded(canvas, r, dp(15f), WHITE); canvas.drawRoundRect(r, dp(15f), dp(15f), line)
            drawLeaf(canvas, r.left + dp(29f), r.centerY(), dp(15f), YELLOW)
            title(canvas, route, r.left + dp(55f), r.top + dp(29f), 17f, INK)
            label(canvas, detail, r.left + dp(55f), r.top + dp(49f), 12f, MUTED, false)
            title(canvas, price, r.right - dp(19f), r.top + dp(38f), 18f, GREEN, right = true)
        }
        private fun drawBottomNav(canvas: Canvas, width: Float) {
            val top = height - dp(75f)
            canvas.drawRect(0f, top, width, height.toFloat(), paint(WHITE))
            canvas.drawLine(0f, top, width, top, line)
            val entries = listOf("Home", if (transporter) "Runs" else "Harvests", "Journey", "Profile")
            entries.forEachIndexed { i, name ->
                val x = width * (i + .5f) / entries.size
                if (i == 0) canvas.drawCircle(x, top + dp(20f), dp(4f), green) else canvas.drawCircle(x, top + dp(20f), dp(3f), paleGreen)
                label(canvas, name, x, top + dp(48f), 11f, if (i == 0) GREEN else MUTED, i == 0, center = true)
            }
        }
        private fun drawTopFolk(canvas: Canvas, width: Float) { for (x in 12..width.toInt() step dp(18f).toInt()) drawLeaf(canvas, x.toFloat(), dp(11f), dp(6f), GREEN) }
        private fun drawFolkField(canvas: Canvas, r: RectF) { for (x in (r.left + dp(20f)).toInt()..r.right.toInt() step dp(30f).toInt()) { drawLeaf(canvas, x.toFloat(), r.bottom - dp(22f), dp(8f), 0xFF65A967.toInt()) } }
        private fun drawCropMedallion(canvas: Canvas, x: Float, y: Float, radius: Float) { canvas.drawCircle(x, y, radius, yellow); canvas.drawCircle(x, y, radius - dp(5f), orange); canvas.drawCircle(x, y, radius - dp(13f), paint(PAPER)); drawLeaf(canvas, x - dp(17f), y - dp(20f), dp(18f), GREEN); drawLeaf(canvas, x + dp(17f), y - dp(20f), dp(18f), 0xFF65A967.toInt()); canvas.drawCircle(x, y + dp(7f), dp(14f), paint(0xFFD94A38.toInt())); canvas.drawCircle(x, y + dp(7f), dp(5f), paint(0xFFFEF7DB.toInt())) }
        private fun drawSmallFlower(canvas: Canvas, x: Float, y: Float, r: Float) { repeat(8) { i -> val a = Math.PI * 2 * i / 8; canvas.drawCircle((x + kotlin.math.cos(a).toFloat() * r).toFloat(), (y + kotlin.math.sin(a).toFloat() * r).toFloat(), r * .52f, orange) }; canvas.drawCircle(x, y, r * .55f, yellow); canvas.drawCircle(x, y, r * .23f, INK.let { Paint(Paint.ANTI_ALIAS_FLAG).apply { color = it } }) }
        private fun drawLeaf(canvas: Canvas, x: Float, y: Float, s: Float, color: Int) { val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }; val path = Path().apply { moveTo(x, y); quadTo(x + s, y - s, x + s * 1.3f, y); quadTo(x + s, y + s, x, y) }; canvas.drawPath(path, p); canvas.drawLine(x + s * .15f, y, x + s, y, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = INK; strokeWidth = dp(.8f) }) }
        private fun rounded(canvas: Canvas, rect: RectF, radius: Float, color: Int) { canvas.drawRoundRect(rect, radius, radius, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }) }
        private fun paint(color: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
        private fun title(canvas: Canvas, value: String, x: Float, y: Float, sp: Float, color: Int, right: Boolean = false) { ink.textSize = dp(sp); ink.typeface = Typeface.create("sans", Typeface.BOLD); ink.color = color; ink.textAlign = if (right) Paint.Align.RIGHT else Paint.Align.LEFT; canvas.drawText(value, x, y, ink) }
        private fun label(canvas: Canvas, value: String, x: Float, y: Float, sp: Float, color: Int, bold: Boolean, center: Boolean = false, right: Boolean = false) { ink.textSize = dp(sp); ink.typeface = Typeface.create("sans", if (bold) Typeface.BOLD else Typeface.NORMAL); ink.color = color; ink.textAlign = if (center) Paint.Align.CENTER else if (right) Paint.Align.RIGHT else Paint.Align.LEFT; canvas.drawText(value, x, y, ink) }
        private fun dp(value: Float) = value * resources.displayMetrics.density
    }

    companion object { const val PAPER = 0xFFFFFDF1.toInt(); const val WHITE = 0xFFFFFFFF.toInt(); const val INK = 0xFF183C30.toInt(); const val GREEN = 0xFF14634B.toInt(); const val PALE_GREEN = 0xFFDCECCB.toInt(); const val YELLOW = 0xFFF6D64A.toInt(); const val ORANGE = 0xFFEE7651.toInt(); const val LINE = 0xFFDFE2C8.toInt(); const val MUTED = 0xFF6C776A.toInt() }
}
