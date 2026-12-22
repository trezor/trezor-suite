internal import ExpoModulesCore
import UIKit

final class SideBarLayoutModule: Module {
  func definition() -> ModuleDefinition {
    Name("SideBarLayout")

    View(SideBarLayoutView.self) {
      Events("onBarPositionChange")

      Prop("edge") { (view, edge: SideBarEdge) in
        view.edge = edge
      }

      Prop("barWidth") { (view, barWidth: Double) in
        view.barWidth = barWidth
      }

      OnViewDidUpdateProps { view in
        view.trackBar()
      }
    }
  }
}

private enum SideBarEdge: String, Enumerable {
  case left
  case right

  var rectEdge: UIRectEdge {
    self == .left ? .left : .right
  }
}

private final class SideBarLayoutView: ExpoView {
  let onBarPositionChange = EventDispatcher()
  var edge: SideBarEdge?
  var barWidth: Double?
  private var barTop: NSLayoutConstraint?
  private let spacer = BarSpacer()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)

    spacer.translatesAutoresizingMaskIntoConstraints = false
    addSubview(spacer)
    NSLayoutConstraint.activate([
      spacer.topAnchor.constraint(equalTo: topAnchor),
      spacer.leadingAnchor.constraint(equalTo: leadingAnchor),
      spacer.trailingAnchor.constraint(equalTo: trailingAnchor)
    ])
    spacer.onHeightChange = { [weak self] top in
      self?.onBarPositionChange(["top": top])
    }
  }

  func trackBar() {
    #if canImport(UIKit, _version: 9127.0.85)
    if #available(iOS 27.1, *), let edge, let barWidth {
      let guide = layoutGuide(for: .bar(onEdge: edge.rectEdge, extent: CGFloat(barWidth)))
      barTop?.isActive = false
      barTop = spacer.bottomAnchor.constraint(equalTo: guide.topAnchor)
      barTop?.isActive = true
    }
    #endif
  }
}

// The system can expand the Dynamic Island without resizing the window or its safe area.
private final class BarSpacer: UIView {
  var onHeightChange: ((CGFloat) -> Void)?
  private var previousHeight: CGFloat?

  override func layoutSubviews() {
    super.layoutSubviews()
    guard window != nil, bounds.height != previousHeight else { return }
    previousHeight = bounds.height
    onHeightChange?(bounds.height)
  }
}
